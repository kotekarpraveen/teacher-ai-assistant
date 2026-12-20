import { afterEach, describe, expect, it, vi } from "vitest";
import type { LessonGenerationContext } from "../packages/ai/src/types";
import { OpenAIProvider } from "../packages/ai/src/providers/openaiProvider";
import { ProviderRequestError } from "../packages/ai/src/providers/providerError";

const context: LessonGenerationContext = {
  classId: "class-1",
  grade: "8",
  subject: "Science",
  topic: "Microorganisms",
  durationMinutes: 40,
  difficulty: "MEDIUM",
};

describe("OpenAIProvider request failure classification", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([408, 409, 425, 429, 500, 502, 503])(
    "marks HTTP %i as retryable",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          status,
          statusText: "Provider error",
          text: async () => "temporary failure",
        }),
      );
      const provider = new OpenAIProvider({
        apiKey: "test-key",
        timeoutMs: 5000,
      });

      await expect(provider.generateLesson(context)).rejects.toMatchObject({
        name: "ProviderRequestError",
        retryable: true,
        statusCode: status,
      });
    },
  );

  it.each([400, 401, 403, 404])(
    "does not retry permanent HTTP %i failures",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          status,
          statusText: "Provider error",
          text: async () => "permanent failure",
        }),
      );
      const provider = new OpenAIProvider({ apiKey: "test-key" });

      await expect(provider.generateLesson(context)).rejects.toMatchObject({
        name: "ProviderRequestError",
        retryable: false,
        statusCode: status,
      });
    },
  );

  it("classifies network failures as retryable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("fetch failed")),
    );
    const provider = new OpenAIProvider({ apiKey: "test-key" });

    await expect(provider.generateLesson(context)).rejects.toBeInstanceOf(
      ProviderRequestError,
    );
    await expect(provider.generateLesson(context)).rejects.toMatchObject({
      retryable: true,
    });
  });
});
