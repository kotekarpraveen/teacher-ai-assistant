import { beforeEach, describe, expect, it, vi } from "vitest";

const { updateMock } = vi.hoisted(() => ({ updateMock: vi.fn() }));

vi.mock("../repositories/generation-request.repository", () => ({
  GenerationRequestRepository: {
    update: updateMock,
  },
}));

import { completeTrackedGeneration } from "./generation-execution.service";

describe("completeTrackedGeneration", () => {
  beforeEach(() => {
    updateMock.mockReset();
    updateMock.mockResolvedValue(undefined);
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
      outputMetadata: { qualityScore: 92 },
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
