import {
  GenerationPipelineError,
  runGenerationPipeline,
  type GenerationPipelineOptions,
} from "@teacher-ai/ai";
import type { Prisma } from "@prisma/client";
import { GenerationRequestRepository } from "../repositories/generation-request.repository";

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
    if (!(cause instanceof GenerationPipelineError)) {
      throw cause;
    }

    await GenerationRequestRepository.update(generationRequestId, {
      status: "FAILED",
      errorCode: cause.stage,
      errorMessage: cause.details || cause.message,
      completedAt: new Date(),
    });

    const error = new Error(cause.message) as Error & { statusCode?: number };
    error.statusCode =
      cause.stage === "SAFETY_VIOLATION" ||
      cause.stage === "WORKLOAD_CHECK_FAILED"
        ? 422
        : 502;
    throw error;
  }
}

export async function completeTrackedGeneration<TResult>(
  generationRequestId: string,
  providerResult: TResult,
  metadata: {
    resourceId: string;
    outputMetadata: Prisma.InputJsonValue;
    getMetrics: (result: TResult) => {
      latencyMs?: number;
      inputTokens?: number;
      outputTokens?: number;
      estimatedCost?: number;
    };
  },
): Promise<void> {
  const metrics = metadata.getMetrics(providerResult);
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

  await GenerationRequestRepository.update(generationRequestId, {
    status: "COMPLETED",
    resourceId: metadata.resourceId,
    ...(provider ? { provider } : {}),
    ...(model ? { model } : {}),
    outputMetadata: metadata.outputMetadata,
    ...metrics,
    completedAt: new Date(),
  });
}

export async function failTrackedGeneration(
  generationRequestId: string,
  errorCode: string,
  error: unknown,
): Promise<void> {
  const message =
    error instanceof Error ? error.message : "Resource persistence failed";

  await GenerationRequestRepository.update(generationRequestId, {
    status: "FAILED",
    errorCode,
    errorMessage: message,
    completedAt: new Date(),
  });
}
