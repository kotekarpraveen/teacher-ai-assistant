import type {
  EducationalQualityResult,
  SafetyCheckResult,
} from "../types";

export type GenerationPipelineStage =
  | "PROVIDER_ERROR"
  | "MALFORMED_JSON"
  | "SCHEMA_VALIDATION_FAILED"
  | "SAFETY_VIOLATION"
  | "WORKLOAD_CHECK_FAILED"
  | "QUALITY_CHECK_FAILED";

export class GenerationPipelineError extends Error {
  constructor(
    public readonly stage: GenerationPipelineStage,
    message: string,
    public readonly details?: string,
  ) {
    super(message);
    this.name = "GenerationPipelineError";
  }
}

export interface GenerationPipelineResult<TResult, TContent> {
  providerResult: TResult;
  content: TContent;
  quality: EducationalQualityResult;
}

export interface GenerationPipelineOptions<TResult, TContent> {
  generate: () => Promise<TResult>;
  getRawOutput: (result: TResult) => string;
  getParsedContent?: (result: TResult) => TContent | undefined;
  parseJson: (rawOutput: string) => unknown;
  transformParsedOutput?: (parsed: unknown) => unknown;
  validateSchema: (parsed: unknown) => {
    success: boolean;
    data?: TContent;
    error?: string;
  };
  checkSafety: (content: TContent) => SafetyCheckResult;
  checkWorkload?: (content: TContent) => {
    isAcceptable: boolean;
    reason?: string;
  };
  checkQuality: (content: TContent) => EducationalQualityResult;
}

/**
 * Shared, provider-agnostic execution pipeline for generated teaching content.
 *
 * Provider fallback/retry policy stays inside the configured AIProvider.
 * This pipeline owns the common trust boundary after generation: parse,
 * structured schema validation, safety validation, and quality validation.
 * It never repairs malformed output or returns content that failed a gate.
 */
export async function runGenerationPipeline<TResult, TContent>(
  options: GenerationPipelineOptions<TResult, TContent>,
): Promise<GenerationPipelineResult<TResult, TContent>> {
  let providerResult: TResult;
  try {
    providerResult = await options.generate();
  } catch (error: unknown) {
    const details =
      error instanceof Error ? error.message : "Unknown provider error";
    throw new GenerationPipelineError(
      "PROVIDER_ERROR",
      "AI provider failed to generate content",
      details,
    );
  }

  let parsed: unknown;
  try {
    const suppliedContent = options.getParsedContent?.(providerResult);
    parsed =
      suppliedContent !== undefined
        ? suppliedContent
        : options.parseJson(options.getRawOutput(providerResult));
  } catch (error: unknown) {
    const details =
      error instanceof Error ? error.message : "Unknown JSON parsing error";
    throw new GenerationPipelineError(
      "MALFORMED_JSON",
      "AI output could not be parsed as valid JSON",
      details,
    );
  }

  if (options.transformParsedOutput) {
    try {
      parsed = options.transformParsedOutput(parsed);
    } catch (error: unknown) {
      throw new GenerationPipelineError(
        "SCHEMA_VALIDATION_FAILED",
        "AI output failed resource-specific preprocessing",
        error instanceof Error ? error.message : "Output preprocessing failed",
      );
    }
  }

  const schema = options.validateSchema(parsed);
  if (!schema.success || schema.data === undefined) {
    throw new GenerationPipelineError(
      "SCHEMA_VALIDATION_FAILED",
      "AI output did not match the required content structure",
      schema.error || "Schema validation failed",
    );
  }

  const safety = options.checkSafety(schema.data);
  if (!safety.isSafe) {
    throw new GenerationPipelineError(
      "SAFETY_VIOLATION",
      "Generated content failed the safety check",
      safety.reason || "Safety check failed",
    );
  }

  if (options.checkWorkload) {
    const workload = options.checkWorkload(schema.data);
    if (!workload.isAcceptable) {
      throw new GenerationPipelineError(
        "WORKLOAD_CHECK_FAILED",
        "Generated content failed the workload check",
        workload.reason || "Workload check failed",
      );
    }
  }

  const quality = options.checkQuality(schema.data);
  if (!quality.isAcceptable) {
    throw new GenerationPipelineError(
      "QUALITY_CHECK_FAILED",
      "Generated content failed the educational quality check",
      quality.feedback?.join("; ") || "Quality check failed",
    );
  }

  return {
    providerResult,
    content: schema.data,
    quality,
  };
}
