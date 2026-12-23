import {
  GenerationPipelineError,
  runGenerationPipeline,
  type GenerationPipelineOptions,
} from "@teacher-ai/ai";
import type { Prisma } from "@prisma/client";
import { GenerationRequestRepository } from "../repositories/generation-request.repository";
import { prisma } from "../utils/prisma";

export type GenerationContentType = "LESSON" | "WORKSHEET" | "QUIZ" | "HOMEWORK";

export interface GenerationOutputMetadataInput {
  contentType: GenerationContentType;
  promptVersion: string;
  providerPromptVersion: string;
  qualityScore: number;
  retryCount?: number;
  fallbackUsed?: boolean;
  generationMode?: "CREATE" | "REGENERATE";
  details?: Record<string, Prisma.InputJsonValue | null>;
}

export function buildGenerationOutputMetadata(
  input: GenerationOutputMetadataInput,
): Prisma.InputJsonObject {
  if (!input.promptVersion.trim()) {
    throw new Error("Generation promptVersion must not be empty");
  }
  if (!input.providerPromptVersion.trim()) {
    throw new Error("Generation providerPromptVersion must not be empty");
  }
  if (!Number.isFinite(input.qualityScore) || input.qualityScore < 0 || input.qualityScore > 100) {
    throw new Error("Generation qualityScore must be between 0 and 100");
  }
  if (
    input.retryCount !== undefined &&
    (!Number.isInteger(input.retryCount) || input.retryCount < 0)
  ) {
    throw new Error("Generation retryCount must be a non-negative integer");
  }

  return {
    ...input.details,
    schemaVersion: 1,
    contentType: input.contentType,
    promptVersion: input.promptVersion,
    providerPromptVersion: input.providerPromptVersion,
    retryCount: input.retryCount ?? 0,
    fallbackUsed: input.fallbackUsed ?? false,
    generationMode: input.generationMode ?? "CREATE",
    qualityScore: input.qualityScore,
  };
}

export interface TrackedGenerationResult<TResult, TContent> {
  providerResult: TResult;
  content: TContent;
  quality: {
    isAcceptable: boolean;
    score: number;
    feedback?: string[];
  };
}

export async function executeTrackedGeneration<TResult, TContent>(
  generationRequestId: string,
  options: GenerationPipelineOptions<TResult, TContent>,
): Promise<TrackedGenerationResult<TResult, TContent>> {
  try {
    return await runGenerationPipeline(options);
  } catch (cause: unknown) {
    const pipelineError =
      cause instanceof GenerationPipelineError ? cause : undefined;
    const errorCode = pipelineError?.stage ?? "GENERATION_EXECUTION_ERROR";
    const errorMessage =
      pipelineError?.details ||
      (cause instanceof Error ? cause.message : "Unexpected generation error");

    try {
      await GenerationRequestRepository.transitionPending(generationRequestId, {
        status: "FAILED",
        errorCode,
        errorMessage,
        completedAt: new Date(),
      });
    } catch (trackingError: unknown) {
      throw new AggregateError(
        [cause, trackingError],
        "Generation failed and its failure status could not be recorded",
        { cause: trackingError },
      );
    }

    const error = new Error(
      pipelineError?.message || "AI generation failed unexpectedly",
      { cause },
    ) as Error & { statusCode?: number };
    error.statusCode =
      pipelineError?.stage === "SAFETY_VIOLATION" ||
      pipelineError?.stage === "WORKLOAD_CHECK_FAILED"
        ? 422
        : 502;
    throw error;
  }
}

function assertStandardGenerationOutputMetadata(
  value: Prisma.InputJsonValue,
): asserts value is Prisma.InputJsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("Generation output metadata must be a JSON object");
  }

  const metadata = value as Record<string, unknown>;
  const validContentTypes = ["LESSON", "WORKSHEET", "QUIZ", "HOMEWORK"];
  if (metadata.schemaVersion !== 1) {
    throw new Error("Generation output metadata schemaVersion must be 1");
  }
  if (!validContentTypes.includes(String(metadata.contentType))) {
    throw new Error("Generation output metadata contentType is invalid");
  }
  if (typeof metadata.promptVersion !== "string" || !metadata.promptVersion.trim()) {
    throw new Error("Generation output metadata promptVersion is required");
  }
  if (
    typeof metadata.providerPromptVersion !== "string" ||
    !metadata.providerPromptVersion.trim()
  ) {
    throw new Error("Generation output metadata providerPromptVersion is required");
  }
  if (metadata.generationMode !== "CREATE" && metadata.generationMode !== "REGENERATE") {
    throw new Error("Generation output metadata generationMode is invalid");
  }
  if (
    typeof metadata.qualityScore !== "number" ||
    !Number.isFinite(metadata.qualityScore) ||
    metadata.qualityScore < 0 ||
    metadata.qualityScore > 100
  ) {
    throw new Error("Generation output metadata qualityScore is invalid");
  }
  if (
    typeof metadata.retryCount !== "number" ||
    !Number.isInteger(metadata.retryCount) ||
    metadata.retryCount < 0
  ) {
    throw new Error("Generation output metadata retryCount is invalid");
  }
  if (typeof metadata.fallbackUsed !== "boolean") {
    throw new Error("Generation output metadata fallbackUsed is required");
  }
}

export async function completeTrackedGeneration<TResult>(
  generationRequestId: string,
  providerResult: TResult,
  metadata: {
    resourceId: string;
    outputMetadata: Prisma.InputJsonValue;
    tx?: Prisma.TransactionClient;
    getMetrics: (result: TResult) => {
      latencyMs?: number;
      inputTokens?: number;
      outputTokens?: number;
      estimatedCost?: number;
    };
  },
): Promise<void> {
  if (!metadata.resourceId.trim()) {
    throw new Error("A persisted resource ID is required to complete generation");
  }

  assertStandardGenerationOutputMetadata(metadata.outputMetadata);

  const metrics = metadata.getMetrics(providerResult);
  for (const [key, value] of Object.entries(metrics)) {
    if (value !== undefined && (!Number.isFinite(value) || value < 0)) {
      throw new Error(`Generation metric ${key} must be a finite non-negative number`);
    }
  }
  for (const key of ["inputTokens", "outputTokens"] as const) {
    const value = metrics[key];
    if (value !== undefined && !Number.isInteger(value)) {
      throw new Error(`Generation metric ${key} must be an integer`);
    }
  }

  const providerDetails =
    typeof providerResult === "object" && providerResult !== null
      ? (providerResult as { provider?: unknown; model?: unknown })
      : {};
  const provider =
    typeof providerDetails.provider === "string"
      ? providerDetails.provider
      : undefined;
  const model =
    typeof providerDetails.model === "string"
      ? providerDetails.model
      : undefined;

  if (!provider?.trim() || !model?.trim()) {
    throw new Error("Accepted generation result must include its actual provider and model");
  }

  const transition = await GenerationRequestRepository.transitionPending(
    generationRequestId,
    {
      status: "COMPLETED",
      resourceId: metadata.resourceId,
      provider,
      model,
      outputMetadata: metadata.outputMetadata,
      ...metrics,
      completedAt: new Date(),
    },
    metadata.tx,
  );

  if (transition.count !== 1) {
    throw new Error(
      "Generation request is no longer pending; completion was rejected",
    );
  }
}

export async function failTrackedGeneration(
  generationRequestId: string,
  errorCode: string,
  error: unknown,
): Promise<void> {
  const message =
    error instanceof Error ? error.message : "Resource persistence failed";

  await GenerationRequestRepository.transitionPending(generationRequestId, {
    status: "FAILED",
    errorCode,
    errorMessage: message,
    completedAt: new Date(),
  });
}

export async function persistTrackedGeneration<
  TResult,
  TResource extends { id: string },
>(
  generationRequestId: string,
  providerResult: TResult,
  metadata: {
    outputMetadata: Prisma.InputJsonValue;
    getMetrics: (result: TResult) => {
      latencyMs?: number;
      inputTokens?: number;
      outputTokens?: number;
      estimatedCost?: number;
    };
    persistResource: (
      tx: Prisma.TransactionClient,
    ) => Promise<TResource>;
  },
): Promise<TResource> {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const resource = await metadata.persistResource(tx);
        await completeTrackedGeneration(generationRequestId, providerResult, {
          resourceId: resource.id,
          outputMetadata: metadata.outputMetadata,
          getMetrics: metadata.getMetrics,
          tx,
        });
        return resource;
      },
      { maxWait: 15000, timeout: 30000 },
    );
  } catch (error: unknown) {
    try {
      await failTrackedGeneration(
        generationRequestId,
        "RESOURCE_PERSISTENCE_FAILED",
        error,
      );
    } catch (trackingError: unknown) {
      throw new AggregateError(
        [error, trackingError],
        "Resource persistence failed and its generation failure status could not be recorded",
        { cause: trackingError },
      );
    }
    throw error;
  }
}
