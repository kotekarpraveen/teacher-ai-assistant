import { describe, expect, it, vi } from "vitest";
import type {
  AIProvider,
  LessonGenerationContext,
  LessonGenerationResult,
} from "../types";
import { FallbackAIProvider } from "./fallbackProvider";

const lessonResult = (provider: string): LessonGenerationResult => ({
  rawOutput: "{}",
  provider,
  model: provider === "OPENAI" ? "gpt-test" : "mock-pedagogy-v1",
  promptVersion: "lesson/test",
  latencyMs: 10,
  inputTokens: 0,
  outputTokens: 0,
  estimatedCost: 0,
});

const context = (preferredLanguage = "English"): LessonGenerationContext => ({
  classId: "class-1",
  grade: "8",
  subject: "Science",
  topic: "Microorganisms",
  durationMinutes: 40,
  difficulty: "MEDIUM",
  preferredLanguage,
});

describe("FallbackAIProvider", () => {
  it("returns a clearly identified sample when the live provider fails", async () => {
    const primary = {
      generateLesson: vi.fn().mockRejectedValue(new Error("provider unavailable")),
    } as unknown as AIProvider;
    const fallback = {
      generateLesson: vi.fn().mockResolvedValue(lessonResult("MOCK")),
    } as unknown as AIProvider;
    const provider = new FallbackAIProvider(primary, fallback);

    const result = await provider.generateLesson(context());

    expect(primary.generateLesson).toHaveBeenCalledOnce();
    expect(fallback.generateLesson).toHaveBeenCalledOnce();
    expect(result.provider).toBe("MOCK_FALLBACK");
    expect(result.model).toBe("mock-pedagogy-v1");
  });

  it("does not use a fallback when live generation succeeds", async () => {
    const primary = {
      generateLesson: vi.fn().mockResolvedValue(lessonResult("OPENAI")),
    } as unknown as AIProvider;
    const fallback = {
      generateLesson: vi.fn(),
    } as unknown as AIProvider;
    const provider = new FallbackAIProvider(primary, fallback);

    const result = await provider.generateLesson(context());

    expect(result.provider).toBe("OPENAI");
    expect(fallback.generateLesson).not.toHaveBeenCalled();
  });

  it("does not silently return English fallback for Kannada requests", async () => {
    const primaryError = new Error("provider unavailable");
    const primary = {
      generateLesson: vi.fn().mockRejectedValue(primaryError),
    } as unknown as AIProvider;
    const fallback = {
      generateLesson: vi.fn(),
    } as unknown as AIProvider;
    const provider = new FallbackAIProvider(primary, fallback);

    await expect(provider.generateLesson(context("ಕನ್ನಡ"))).rejects.toBe(primaryError);
    expect(fallback.generateLesson).not.toHaveBeenCalled();
  });
});
