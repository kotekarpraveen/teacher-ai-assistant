import {
  GenerationPipelineError,
  runGenerationPipeline,
  type GenerationPipelineOptions,
} from "@teacher-ai/ai";
import type { Prisma } from "@prisma/client";
import { GenerationRequestRepository } from "../repositories/generation-request.repository";
import { prisma } from "../utils/prisma";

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
      await GenerationRequestRepository.update(generationRequestId, {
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
  }, metadata.tx);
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
