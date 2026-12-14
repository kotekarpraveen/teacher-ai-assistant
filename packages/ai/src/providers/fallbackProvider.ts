import type {
  AIProvider,
  LessonGenerationContext,
  LessonGenerationResult,
  WorksheetGenerationContext,
  WorksheetGenerationResult,
  QuizGenerationContext,
  QuizGenerationResult,
  HomeworkGenerationContext,
  HomeworkGenerationResult,
} from "../types";

/**
 * Uses a deterministic sample provider only when the configured live provider
 * fails. The fallback currently supports English output only; it deliberately
 * does not silently return English for a Kannada request.
 */
export class FallbackAIProvider implements AIProvider {
  constructor(
    private readonly primary: AIProvider,
    private readonly fallback: AIProvider,
  ) {}

  private shouldFallback(language?: string | null): boolean {
    const normalized = language?.trim().toLowerCase();
    return !normalized || normalized === "english";
  }

  private async runWithFallback<T extends { provider: string; model: string }>(
    operation: () => Promise<T>,
    fallbackOperation: () => Promise<T>,
    language?: string | null,
  ): Promise<T> {
    try {
      return await operation();
    } catch (primaryError) {
      if (!this.shouldFallback(language)) {
        throw primaryError;
      }

      try {
        const result = await fallbackOperation();
        return {
          ...result,
          provider: "MOCK_FALLBACK",
          model: "mock-pedagogy-v1",
        };
      } catch {
        throw primaryError;
      }
    }
  }

  generateLesson(context: LessonGenerationContext): Promise<LessonGenerationResult> {
    return this.runWithFallback(
      () => this.primary.generateLesson(context),
      () => this.fallback.generateLesson(context),
      context.preferredLanguage,
    );
  }

  generateWorksheet(context: WorksheetGenerationContext): Promise<WorksheetGenerationResult> {
    return this.runWithFallback(
      () => this.primary.generateWorksheet(context),
      () => this.fallback.generateWorksheet(context),
      context.preferredLanguage,
    );
  }

  generateQuiz(context: QuizGenerationContext): Promise<QuizGenerationResult> {
    return this.runWithFallback(
      () => this.primary.generateQuiz(context),
      () => this.fallback.generateQuiz(context),
      context.preferredLanguage,
    );
  }

  generateHomework(context: HomeworkGenerationContext): Promise<HomeworkGenerationResult> {
    return this.runWithFallback(
      () => this.primary.generateHomework(context),
      () => this.fallback.generateHomework(context),
      context.preferredLanguage,
    );
  }
}
