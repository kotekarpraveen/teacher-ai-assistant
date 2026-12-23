import { beforeEach, describe, expect, it, vi } from "vitest";

const { updateMock } = vi.hoisted(() => ({ updateMock: vi.fn() }));

vi.mock("../repositories/generation-request.repository", () => ({
  GenerationRequestRepository: {
    transitionPending: updateMock,
  },
}));

import {
  buildGenerationOutputMetadata,
  completeTrackedGeneration,
} from "./generation-execution.service";

describe("buildGenerationOutputMetadata", () => {
  it("writes a versioned and consistent metadata envelope while preserving resource details", () => {
    expect(
      buildGenerationOutputMetadata({
        contentType: "QUIZ",
        promptVersion: "quiz/generate.v1",
        providerPromptVersion: "quiz-prompt.v3",
        qualityScore: 94,
        retryCount: 2,
        fallbackUsed: true,
        details: { questionCount: 12, totalMarks: 24 },
      }),
    ).toEqual({
      schemaVersion: 1,
      contentType: "QUIZ",
      promptVersion: "quiz/generate.v1",
      providerPromptVersion: "quiz-prompt.v3",
      retryCount: 2,
      fallbackUsed: true,
      generationMode: "CREATE",
      qualityScore: 94,
      questionCount: 12,
      totalMarks: 24,
    });
  });

  it("rejects invalid prompt versions and quality scores", () => {
    expect(() =>
      buildGenerationOutputMetadata({
        contentType: "LESSON",
        promptVersion: " ",
        providerPromptVersion: "lesson-prompt.v1",
        qualityScore: 90,
      }),
    ).toThrow("Generation promptVersion must not be empty");

    expect(() =>
      buildGenerationOutputMetadata({
        contentType: "LESSON",
        promptVersion: "lesson/generate.v1",
        providerPromptVersion: " ",
        qualityScore: 90,
      }),
    ).toThrow("Generation providerPromptVersion must not be empty");

    expect(() =>
      buildGenerationOutputMetadata({
        contentType: "LESSON",
        promptVersion: "lesson/generate.v1",
        providerPromptVersion: "lesson-prompt.v1",
        qualityScore: 101,
      }),
    ).toThrow("Generation qualityScore must be between 0 and 100");
  });
});

describe("completeTrackedGeneration", () => {
  beforeEach(() => {
    updateMock.mockReset();
    updateMock.mockResolvedValue({ count: 1 });
  });

  it("rejects completion when the accepted result has no actual provider or model", async () => {
    await expect(
      completeTrackedGeneration(
        "generation-missing-provider",
        { latencyMs: 10 },
        {
          resourceId: "lesson-1",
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
          getMetrics: (result) => ({ latencyMs: result.latencyMs }),
        },
      ),
    ).rejects.toThrow(
      "Accepted generation result must include its actual provider and model",
    );
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("rejects invalid usage metrics before persisting completion", async () => {
    await expect(
      completeTrackedGeneration(
        "generation-invalid-metrics",
        { provider: "OPENAI", model: "gpt-test", inputTokens: 1.5 },
        {
          resourceId: "lesson-1",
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
          getMetrics: (result) => ({ inputTokens: result.inputTokens }),
        },
      ),
    ).rejects.toThrow("Generation metric inputTokens must be an integer");
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("rejects a completion when another worker already transitioned the request", async () => {
    updateMock.mockResolvedValueOnce({ count: 0 });

    await expect(
      completeTrackedGeneration(
        "generation-already-terminal",
        { provider: "OPENAI", model: "gpt-test" },
        {
          resourceId: "lesson-1",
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
          getMetrics: () => ({}),
        },
      ),
    ).rejects.toThrow(
      "Generation request is no longer pending; completion was rejected",
    );

    expect(updateMock).toHaveBeenCalledOnce();
  });

  it("persists the actual provider, model and usage metrics from the accepted result", async () => {
    const providerResult = {
      provider: "MOCK_FALLBACK",
      model: "mock-pedagogy-v1",
      latencyMs: 321,
      inputTokens: 120,
      outputTokens: 240,
      estimatedCost: 0,
    };

    await completeTrackedGeneration("generation-1", providerResult, {
      resourceId: "lesson-1",
      outputMetadata: {
        schemaVersion: 1,
        contentType: "LESSON",
        promptVersion: "lesson/test.v1",
        providerPromptVersion: "lesson/provider-test.v1",
        generationMode: "CREATE",
        qualityScore: 92,
        retryCount: 2,
        fallbackUsed: true,
      },
      getMetrics: (result) => ({
        latencyMs: result.latencyMs,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        estimatedCost: result.estimatedCost,
      }),
    });

    expect(updateMock).toHaveBeenCalledOnce();
    expect(updateMock).toHaveBeenCalledWith(
      "generation-1",
      expect.objectContaining({
        status: "COMPLETED",
        resourceId: "lesson-1",
        provider: "MOCK_FALLBACK",
        model: "mock-pedagogy-v1",
        latencyMs: 321,
        inputTokens: 120,
        outputTokens: 240,
        estimatedCost: 0,
      }),
      undefined,
    );
  });
});
