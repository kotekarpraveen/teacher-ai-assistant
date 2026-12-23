import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  AIProvider,
  LessonGenerationContext,
  LessonGenerationResult,
} from "../../../../packages/ai/src/types";
import { ProviderRequestError } from "../../../../packages/ai/src/providers/providerError";
import { ResilientAIProvider } from "../../../../packages/ai/src/providers/resilientProvider";
import type { Prisma } from "@prisma/client";
import {
  completeTrackedGeneration,
  executeTrackedGeneration,
  persistTrackedGeneration,
} from "./generation-execution.service";

const { updateMock, transactionMock } = vi.hoisted(() => ({
  updateMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("../utils/prisma", () => ({
  prisma: { $transaction: transactionMock },
}));

vi.mock("../repositories/generation-request.repository", () => ({
  GenerationRequestRepository: {
    transitionPending: updateMock,
  },
}));

const context: LessonGenerationContext = {
  classId: "class-1",
  grade: "8",
  subject: "Science",
  topic: "Microorganisms",
  durationMinutes: 40,
  difficulty: "MEDIUM",
  preferredLanguage: "English",
};

function result(title = "Microorganisms"): LessonGenerationResult {
  return {
    rawOutput: JSON.stringify({ title }),
    provider: "OPENAI",
    model: "gpt-test",
    promptVersion: "lesson/integration-test",
    latencyMs: 12,
    inputTokens: 20,
    outputTokens: 30,
    estimatedCost: 0.001,
  };
}

function providerWithLesson(
  generateLesson: AIProvider["generateLesson"],
): AIProvider {
  return {
    generateLesson,
    generateWorksheet: vi.fn(),
    generateQuiz: vi.fn(),
    generateHomework: vi.fn(),
  } as unknown as AIProvider;
}

function pipelineOptions(provider: AIProvider) {
  return {
    generate: () => provider.generateLesson(context),
    getRawOutput: (generated: LessonGenerationResult) => generated.rawOutput,
    parseJson: (rawOutput: string) => JSON.parse(rawOutput) as unknown,
    validateSchema: (parsed: unknown) => ({
      success: typeof parsed === "object" && parsed !== null,
      data: parsed as { title: string },
    }),
    checkSafety: (content: { title: string }) => ({
      isSafe: content.title !== "unsafe",
      reason: "Unsafe generated title",
    }),
    checkQuality: () => ({ isAcceptable: true, score: 90 }),
  };
}

describe("generation execution resilience integration", () => {
  beforeEach(() => {
    updateMock.mockReset();
    updateMock.mockResolvedValue({ count: 1 });
    transactionMock.mockReset();
  });

  it("retries a transient provider failure before accepting validated content", async () => {
    const primaryCall = vi
      .fn<AIProvider["generateLesson"]>()
      .mockRejectedValueOnce(
        new ProviderRequestError("rate limited", true, 429),
      )
      .mockResolvedValue(result());
    const fallbackCall = vi.fn<AIProvider["generateLesson"]>();
    const provider = new ResilientAIProvider(
      providerWithLesson(primaryCall),
      providerWithLesson(fallbackCall),
      { maxAttempts: 3, baseDelayMs: 0, sleep: vi.fn().mockResolvedValue(undefined) },
    );

    const generated = await executeTrackedGeneration(
      "generation-transient",
      pipelineOptions(provider),
    );

    expect(generated.content).toEqual({ title: "Microorganisms" });
    expect(primaryCall).toHaveBeenCalledTimes(2);
    expect(fallbackCall).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("does not retry or fall back when generated content fails safety validation", async () => {
    const primaryCall = vi.fn<AIProvider["generateLesson"]>().mockResolvedValue(
      result("unsafe"),
    );
    const fallbackCall = vi.fn<AIProvider["generateLesson"]>();
    const provider = new ResilientAIProvider(
      providerWithLesson(primaryCall),
      providerWithLesson(fallbackCall),
      { maxAttempts: 3, baseDelayMs: 0, sleep: vi.fn().mockResolvedValue(undefined) },
    );

    await expect(
      executeTrackedGeneration(
        "generation-unsafe",
        pipelineOptions(provider),
      ),
    ).rejects.toMatchObject({
      message: "Generated content failed the safety check",
      statusCode: 422,
    });

    expect(primaryCall).toHaveBeenCalledOnce();
    expect(fallbackCall).not.toHaveBeenCalled();
    expect(updateMock).toHaveBeenCalledWith(
      "generation-unsafe",
      expect.objectContaining({
        status: "FAILED",
        errorCode: "SAFETY_VIOLATION",
      }),
    );
  });

  it("records unexpected validation errors instead of leaving the request pending", async () => {
    const provider = providerWithLesson(
      vi.fn<AIProvider["generateLesson"]>().mockResolvedValue(result()),
    );
    const options = {
      ...pipelineOptions(provider),
      checkQuality: () => {
        throw new Error("quality evaluator unavailable");
      },
    };

    await expect(
      executeTrackedGeneration("generation-unexpected", options),
    ).rejects.toMatchObject({
      message: "AI generation failed unexpectedly",
      statusCode: 502,
    });

    expect(updateMock).toHaveBeenCalledWith(
      "generation-unexpected",
      expect.objectContaining({
        status: "FAILED",
        errorCode: "GENERATION_EXECUTION_ERROR",
        errorMessage: "quality evaluator unavailable",
      }),
    );
  });

  it("preserves both errors when failure tracking itself cannot be persisted", async () => {
    updateMock.mockRejectedValueOnce(new Error("database unavailable"));
    const provider = providerWithLesson(
      vi.fn<AIProvider["generateLesson"]>().mockResolvedValue(result("unsafe")),
    );

    await expect(
      executeTrackedGeneration(
        "generation-tracking-failed",
        pipelineOptions(provider),
      ),
    ).rejects.toMatchObject({
      name: "AggregateError",
      message: "Generation failed and its failure status could not be recorded",
    });
  });

  it("updates completion metadata using the resource transaction", async () => {
    const tx = {} as Prisma.TransactionClient;

    await completeTrackedGeneration("generation-atomic", result(), {
      resourceId: "lesson-atomic",
      outputMetadata: {
        schemaVersion: 1,
        contentType: "LESSON",
        promptVersion: "lesson/test.v1",
        providerPromptVersion: "lesson/provider-test.v1",
        generationMode: "CREATE",
        qualityScore: 90,
        retryCount: 0,
        fallbackUsed: false,
      },
      tx,
      getMetrics: (generated) => ({
        latencyMs: generated.latencyMs,
        inputTokens: generated.inputTokens,
        outputTokens: generated.outputTokens,
        estimatedCost: generated.estimatedCost,
      }),
    });

    expect(updateMock).toHaveBeenCalledWith(
      "generation-atomic",
      expect.objectContaining({
        status: "COMPLETED",
        resourceId: "lesson-atomic",
      }),
      tx,
    );
  });

  it("rolls back resource persistence when generation completion tracking fails", async () => {
    const committedResourceIds: string[] = [];
    let transactionUsed:
      | (Prisma.TransactionClient & { stagedResourceIds: string[] })
      | undefined;

    transactionMock.mockImplementation(async (callback) => {
      const tx = {
        stagedResourceIds: [],
      } as unknown as Prisma.TransactionClient & {
        stagedResourceIds: string[];
      };
      transactionUsed = tx;
      const result = await callback(tx);
      committedResourceIds.push(...tx.stagedResourceIds);
      return result;
    });
    updateMock.mockImplementation(async (_id, data, tx) => {
      if (tx && data.status === "COMPLETED") {
        expect(tx).toBe(transactionUsed);
        throw new Error("generation completion write failed");
      }
      return undefined;
    });

    await expect(
      persistTrackedGeneration("generation-rollback", result(), {
        outputMetadata: {
        schemaVersion: 1,
        contentType: "LESSON",
        promptVersion: "lesson/test.v1",
        providerPromptVersion: "lesson/provider-test.v1",
        generationMode: "CREATE",
        qualityScore: 90,
        retryCount: 0,
        fallbackUsed: false,
      },
        getMetrics: (generated) => ({
          latencyMs: generated.latencyMs,
          inputTokens: generated.inputTokens,
          outputTokens: generated.outputTokens,
          estimatedCost: generated.estimatedCost,
        }),
        persistResource: async (tx) => {
          expect(tx).toBe(transactionUsed);
          (
            tx as Prisma.TransactionClient & { stagedResourceIds: string[] }
          ).stagedResourceIds.push("lesson-should-rollback");
          return { id: "lesson-should-rollback" };
        },
      }),
    ).rejects.toThrow("generation completion write failed");

    expect(committedResourceIds).toEqual([]);
    expect(updateMock).toHaveBeenLastCalledWith(
      "generation-rollback",
      expect.objectContaining({
        status: "FAILED",
        errorCode: "RESOURCE_PERSISTENCE_FAILED",
      }),
    );
  });
});
