import type {
  AIProvider,
  HomeworkGenerationContext,
  HomeworkGenerationResult,
  LessonGenerationContext,
  LessonGenerationResult,
  QuizGenerationContext,
  QuizGenerationResult,
  WorksheetGenerationContext,
  WorksheetGenerationResult,
} from "../types";
import { isRetryableProviderError } from "./providerError";

export interface ResilientAIProviderOptions {
  /** Total primary-provider attempts, including the first attempt. */
  maxAttempts?: number;
  /** Base delay for exponential backoff between retryable failures. */
  baseDelayMs?: number;
  sleep?: (milliseconds: number) => Promise<void>;
}

const defaultSleep = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

/**
 * Retries only explicitly classified transient provider transport/API failures.
 * A deterministic sample fallback is attempted only after transient retries are
 * exhausted and only for English output. Schema, safety, workload and quality
 * validation happen after this provider returns and are never retried here.
 */
export class ResilientAIProvider implements AIProvider {
  private readonly maxAttempts: number;
  private readonly baseDelayMs: number;
  private readonly sleep: (milliseconds: number) => Promise<void>;

  constructor(
    private readonly primary: AIProvider,
    private readonly fallback?: AIProvider,
    options: ResilientAIProviderOptions = {},
  ) {
    this.maxAttempts = Math.min(3, Math.max(1, options.maxAttempts ?? 3));
    this.baseDelayMs = Math.max(0, options.baseDelayMs ?? 200);
    this.sleep = options.sleep ?? defaultSleep;
  }

  private runFallback<T>(
    operation: (provider: AIProvider) => Promise<T>,
  ): Promise<T> {
    if (!this.fallback) {
      return Promise.reject(new Error("Sample fallback provider is not configured"));
    }
    return operation(this.fallback);
  }

  private shouldFallback(language?: string | null): boolean {
    const normalized = language?.trim().toLowerCase();
    return !normalized || normalized === "english";
  }

  private async run<T extends { provider: string; model: string }>(
    operation: () => Promise<T>,
    fallbackOperation: () => Promise<T>,
    language?: string | null,
  ): Promise<T> {
    let lastError: unknown;
    let retryCount = 0;

    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      try {
        const generated = await operation();
        return {
          ...generated,
          retryCount,
          fallbackUsed: false,
        } as T;
      } catch (error: unknown) {
        lastError = error;
        if (!isRetryableProviderError(error) || attempt === this.maxAttempts) {
          break;
        }
        retryCount += 1;
        await this.sleep(this.baseDelayMs * 2 ** (attempt - 1));
      }
    }

    if (
      !isRetryableProviderError(lastError) ||
      !this.fallback ||
      !this.shouldFallback(language)
    ) {
      throw lastError;
    }

    try {
      const sample = await fallbackOperation();
      return {
        ...sample,
        provider: "MOCK_FALLBACK",
        model: "mock-pedagogy-v1",
        retryCount,
        fallbackUsed: true,
      } as T;
    } catch {
      throw lastError;
    }
  }

  generateLesson(context: LessonGenerationContext): Promise<LessonGenerationResult> {
    return this.run(
      () => this.primary.generateLesson(context),
      () => this.runFallback((fallback) => fallback.generateLesson(context)),
      context.preferredLanguage,
    );
  }

  generateWorksheet(context: WorksheetGenerationContext): Promise<WorksheetGenerationResult> {
    return this.run(
      () => this.primary.generateWorksheet(context),
      () => this.runFallback((fallback) => fallback.generateWorksheet(context)),
      context.preferredLanguage,
    );
  }

  generateQuiz(context: QuizGenerationContext): Promise<QuizGenerationResult> {
    return this.run(
      () => this.primary.generateQuiz(context),
      () => this.runFallback((fallback) => fallback.generateQuiz(context)),
      context.preferredLanguage,
    );
  }

  generateHomework(context: HomeworkGenerationContext): Promise<HomeworkGenerationResult> {
    return this.run(
      () => this.primary.generateHomework(context),
      () => this.runFallback((fallback) => fallback.generateHomework(context)),
      context.preferredLanguage,
    );
  }
}
