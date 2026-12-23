import { describe, expect, it, vi } from "vitest";
import type {
  AIProvider,
  LessonGenerationContext,
  LessonGenerationResult,
  WorksheetGenerationContext,
  QuizGenerationContext,
  HomeworkGenerationContext,
} from "../packages/ai/src/types";
import { ProviderRequestError } from "../packages/ai/src/providers/providerError";
import { ResilientAIProvider } from "../packages/ai/src/providers/resilientProvider";
import { runGenerationPipeline } from "../packages/ai/src/pipeline/generationPipeline";

const context = (preferredLanguage = "English"): LessonGenerationContext => ({
  classId: "class-1",
  grade: "8",
  subject: "Science",
  topic: "Microorganisms",
  durationMinutes: 40,
  difficulty: "MEDIUM",
  preferredLanguage,
});

const result = (provider = "OPENAI"): LessonGenerationResult => ({
  rawOutput: JSON.stringify({ title: "Microorganisms" }),
  provider,
  model: provider === "OPENAI" ? "gpt-test" : "mock-pedagogy-v1",
  promptVersion: "lesson/test",
  latencyMs: 12,
  inputTokens: 20,
  outputTokens: 30,
  estimatedCost: 0.001,
});

const providerWithLesson = (
  generateLesson: AIProvider["generateLesson"],
): AIProvider =>
  ({
    generateLesson,
    generateWorksheet: vi.fn(),
    generateQuiz: vi.fn(),
    generateHomework: vi.fn(),
  }) as unknown as AIProvider;

describe("ResilientAIProvider", () => {
  it("retries a transient provider error and returns the live result", async () => {
    const primaryCall = vi
      .fn<AIProvider["generateLesson"]>()
      .mockRejectedValueOnce(new ProviderRequestError("rate limited", true, 429))
      .mockResolvedValue(result());
    const fallbackCall = vi.fn<AIProvider["generateLesson"]>();
    const sleep = vi.fn().mockResolvedValue(undefined);
    const provider = new ResilientAIProvider(
      providerWithLesson(primaryCall),
      providerWithLesson(fallbackCall),
      { maxAttempts: 3, baseDelayMs: 100, sleep },
    );

    const generated = await provider.generateLesson(context());

    expect(primaryCall).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(100);
    expect(fallbackCall).not.toHaveBeenCalled();
    expect(generated.provider).toBe("OPENAI");
    expect(generated.retryCount).toBe(1);
    expect(generated.fallbackUsed).toBe(false);
  });

  it("uses a clearly labelled English sample after transient retries are exhausted", async () => {
    const primaryCall = vi
      .fn<AIProvider["generateLesson"]>()
      .mockRejectedValue(new ProviderRequestError("service unavailable", true, 503));
    const fallbackCall = vi.fn().mockResolvedValue(result("MOCK"));
    const sleep = vi.fn().mockResolvedValue(undefined);
    const provider = new ResilientAIProvider(
      providerWithLesson(primaryCall),
      providerWithLesson(fallbackCall),
      { maxAttempts: 3, baseDelayMs: 100, sleep },
    );

    const generated = await provider.generateLesson(context());

    expect(primaryCall).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenNthCalledWith(1, 100);
    expect(sleep).toHaveBeenNthCalledWith(2, 200);
    expect(fallbackCall).toHaveBeenCalledOnce();
    expect(generated.provider).toBe("MOCK_FALLBACK");
    expect(generated.model).toBe("mock-pedagogy-v1");
    expect(generated.retryCount).toBe(2);
    expect(generated.fallbackUsed).toBe(true);
  });

  it("does not retry or fall back for non-retryable provider errors", async () => {
    const primaryError = new ProviderRequestError("invalid API key", false, 401);
    const primaryCall = vi.fn().mockRejectedValue(primaryError);
    const fallbackCall = vi.fn();
    const provider = new ResilientAIProvider(
      providerWithLesson(primaryCall),
      providerWithLesson(fallbackCall),
      { sleep: vi.fn().mockResolvedValue(undefined) },
    );

    await expect(provider.generateLesson(context())).rejects.toBe(primaryError);
    expect(primaryCall).toHaveBeenCalledOnce();
    expect(fallbackCall).not.toHaveBeenCalled();
  });

  it("does not return an English sample for Kannada requests", async () => {
    const primaryError = new ProviderRequestError("provider timeout", true);
    const primaryCall = vi.fn().mockRejectedValue(primaryError);
    const fallbackCall = vi.fn();
    const provider = new ResilientAIProvider(
      providerWithLesson(primaryCall),
      providerWithLesson(fallbackCall),
      { maxAttempts: 1, sleep: vi.fn().mockResolvedValue(undefined) },
    );

    await expect(provider.generateLesson(context("ಕನ್ನಡ"))).rejects.toBe(primaryError);
    expect(fallbackCall).not.toHaveBeenCalled();
  });

  it("does not retry or fall back when generated content fails the safety gate", async () => {
    const primaryCall = vi.fn().mockResolvedValue({
      ...result(),
      parsedContent: { title: "Unsafe content" },
    });
    const fallbackCall = vi.fn();
    const provider = new ResilientAIProvider(
      providerWithLesson(primaryCall),
      providerWithLesson(fallbackCall),
      { sleep: vi.fn().mockResolvedValue(undefined) },
    );

    await expect(
      runGenerationPipeline({
        generate: () => provider.generateLesson(context()),
        getRawOutput: (generated) => generated.rawOutput,
        getParsedContent: (generated) =>
          generated.parsedContent as { title: string } | undefined,
        parseJson: JSON.parse,
        validateSchema: (parsed) => ({
          success: true,
          data: parsed as { title: string },
        }),
        checkSafety: () => ({
          isSafe: false,
          reason: "Safety policy test failure",
        }),
        checkQuality: () => ({ isAcceptable: true, score: 100 }),
      }),
    ).rejects.toMatchObject({ stage: "SAFETY_VIOLATION" });

    expect(primaryCall).toHaveBeenCalledOnce();
    expect(fallbackCall).not.toHaveBeenCalled();
  });

  it("does not retry or fall back when generated content fails schema validation", async () => {
    const primaryCall = vi.fn().mockResolvedValue(result());
    const fallbackCall = vi.fn();
    const provider = new ResilientAIProvider(
      providerWithLesson(primaryCall),
      providerWithLesson(fallbackCall),
      { sleep: vi.fn().mockResolvedValue(undefined) },
    );

    await expect(
      runGenerationPipeline({
        generate: () => provider.generateLesson(context()),
        getRawOutput: (generated) => generated.rawOutput,
        parseJson: JSON.parse,
        validateSchema: () => ({
          success: false,
          error: "Schema rejected",
        }),
        checkSafety: () => ({ isSafe: true }),
        checkQuality: () => ({ isAcceptable: true, score: 100 }),
      }),
    ).rejects.toMatchObject({ stage: "SCHEMA_VALIDATION_FAILED" });

    expect(primaryCall).toHaveBeenCalledOnce();
    expect(fallbackCall).not.toHaveBeenCalled();
  });

  it("preserves the primary provider error when sample fallback also fails", async () => {
    const primaryError = new ProviderRequestError("provider timeout", true);
    const primaryCall = vi.fn().mockRejectedValue(primaryError);
    const fallbackCall = vi.fn().mockRejectedValue(new Error("sample unavailable"));
    const provider = new ResilientAIProvider(
      providerWithLesson(primaryCall),
      providerWithLesson(fallbackCall),
      { maxAttempts: 1, sleep: vi.fn().mockResolvedValue(undefined) },
    );

    await expect(provider.generateLesson(context())).rejects.toBe(primaryError);
  });
  it("applies transient retries consistently to lesson, worksheet, quiz and homework generation", async () => {
    const transient = () =>
      new ProviderRequestError("temporary upstream failure", true, 503);
    const makePrimaryCall = () =>
      vi.fn()
        .mockRejectedValueOnce(transient())
        .mockResolvedValue({
          rawOutput: JSON.stringify({ title: "Verified classroom draft" }),
          provider: "OPENAI",
          model: "gpt-test",
          promptVersion: "resource/test",
          latencyMs: 10,
          inputTokens: 20,
          outputTokens: 30,
          estimatedCost: 0.001,
        });

    const lessonCall = makePrimaryCall();
    const worksheetCall = makePrimaryCall();
    const quizCall = makePrimaryCall();
    const homeworkCall = makePrimaryCall();
    const fallbackCall = vi.fn();
    const primary = {
      generateLesson: lessonCall,
      generateWorksheet: worksheetCall,
      generateQuiz: quizCall,
      generateHomework: homeworkCall,
    } as unknown as AIProvider;
    const fallback = {
      generateLesson: fallbackCall,
      generateWorksheet: fallbackCall,
      generateQuiz: fallbackCall,
      generateHomework: fallbackCall,
    } as unknown as AIProvider;
    const provider = new ResilientAIProvider(primary, fallback, {
      maxAttempts: 2,
      baseDelayMs: 0,
      sleep: vi.fn().mockResolvedValue(undefined),
    });

    const worksheetContext: WorksheetGenerationContext = {
      classId: "class-1",
      grade: "8",
      subject: "Science",
      topic: "Microorganisms",
      difficulty: "MEDIUM",
      questionCount: 5,
      questionTypes: ["MULTIPLE_CHOICE"],
      preferredLanguage: "English",
    };
    const quizContext: QuizGenerationContext = {
      ...worksheetContext,
      durationMinutes: 20,
    };
    const homeworkContext: HomeworkGenerationContext = {
      classId: "class-1",
      grade: "8",
      subject: "Science",
      topic: "Microorganisms",
      difficulty: "MEDIUM",
      taskCount: 3,
      estimatedTimeMinutes: 30,
      preferredLanguage: "English",
    };

    const generatedLesson = await provider.generateLesson(context());
    const generatedWorksheet = await provider.generateWorksheet(worksheetContext);
    const generatedQuiz = await provider.generateQuiz(quizContext);
    const generatedHomework = await provider.generateHomework(homeworkContext);

    for (const generated of [
      generatedLesson,
      generatedWorksheet,
      generatedQuiz,
      generatedHomework,
    ]) {
      expect(generated.retryCount).toBe(1);
      expect(generated.fallbackUsed).toBe(false);
    }

    expect(lessonCall).toHaveBeenCalledTimes(2);
    expect(worksheetCall).toHaveBeenCalledTimes(2);
    expect(quizCall).toHaveBeenCalledTimes(2);
    expect(homeworkCall).toHaveBeenCalledTimes(2);
    expect(fallbackCall).not.toHaveBeenCalled();
  });

});
