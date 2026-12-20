import type {
  LessonContent,
  WorksheetContent,
  QuizContent,
  HomeworkContent,
} from "@teacher-ai/contracts";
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
import { LessonPromptBuilder } from "../prompts/lessonPromptBuilder";
import { VisualLessonPromptBuilder } from "../prompts/visualLessonPromptBuilder";
import { LessonOutputValidator } from "../validation/lessonOutputValidator";
import { WorksheetPromptBuilder } from "../prompts/worksheetPromptBuilder";
import { WorksheetOutputValidator } from "../validation/worksheetOutputValidator";
import { QuizPromptBuilder } from "../prompts/quizPromptBuilder";
import { QuizOutputValidator } from "../validation/quizOutputValidator";
import { HomeworkPromptBuilder } from "../prompts/homeworkPromptBuilder";
import { HomeworkOutputValidator } from "../validation/homeworkOutputValidator";
import { ProviderRequestError } from "./providerError";

export interface OpenAIProviderOptions {
  apiKey: string;
  model?: string;
  baseUrl?: string;
  timeoutMs?: number;
}

interface OpenAIChatResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
}

export class OpenAIProvider implements AIProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(options: OpenAIProviderOptions) {
    if (!options.apiKey) {
      throw new Error("OpenAI API key must be provided");
    }
    this.apiKey = options.apiKey;
    this.model = options.model || "gpt-4o-mini";
    this.baseUrl = options.baseUrl || "https://api.openai.com/v1";
    this.timeoutMs = Math.max(1000, options.timeoutMs ?? 30_000);
  }

  private async readCompletionResponse(
    response: Response,
  ): Promise<OpenAIChatResponse> {
    let data: OpenAIChatResponse;
    try {
      data = (await response.json()) as OpenAIChatResponse;
    } catch (error: unknown) {
      throw new ProviderRequestError(
        "OpenAI returned an invalid JSON response",
        true,
        undefined,
        { cause: error },
      );
    }

    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      throw new ProviderRequestError(
        "OpenAI returned an empty or malformed completion",
        true,
      );
    }

    return data;
  }

  async generateLesson(
    context: LessonGenerationContext,
  ): Promise<LessonGenerationResult> {
    const startTime = Date.now();
    const isVisualPrototype = context.curriculumTopicId === "JOYFUL_MATH_C1_CH2_V1";
    const systemPrompt = isVisualPrototype
      ? VisualLessonPromptBuilder.buildSystemPrompt()
      : LessonPromptBuilder.buildSystemPrompt();
    const userPrompt = isVisualPrototype
      ? VisualLessonPromptBuilder.buildUserPrompt(context)
      : LessonPromptBuilder.buildUserPrompt(context);
    const promptVersion = isVisualPrototype
      ? VisualLessonPromptBuilder.PROMPT_VERSION
      : LessonPromptBuilder.PROMPT_VERSION;

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Network error";
      throw new ProviderRequestError(
        `OpenAI connection failed: ${msg}`,
        true,
        undefined,
        { cause: err },
      );
    }

    if (!response.ok) {
      let errorBody = "";
      try {
        errorBody = await response.text();
      } catch {
        // ignore
      }
      const retryable =
        response.status === 408 ||
        response.status === 409 ||
        response.status === 425 ||
        response.status === 429 ||
        response.status >= 500;
      throw new ProviderRequestError(
        `OpenAI API request failed with status ${response.status}: ${errorBody || response.statusText}`,
        retryable,
        response.status,
      );
    }

    const data = await this.readCompletionResponse(response);
    const latencyMs = Math.max(1, Date.now() - startTime);
    const rawOutput = data.choices?.[0]?.message?.content || "{}";
    const inputTokens = data.usage?.prompt_tokens || 0;
    const outputTokens = data.usage?.completion_tokens || 0;

    // Approximate cost: gpt-4o-mini is ~$0.15 / 1M input, ~$0.60 / 1M output
    const estimatedCost =
      (inputTokens / 1_000_000) * 0.15 + (outputTokens / 1_000_000) * 0.6;

    let parsedContent: LessonContent | undefined = undefined;
    try {
      const parsed = LessonOutputValidator.parseJson(rawOutput);
      const validation = LessonOutputValidator.validateSchema(parsed);
      if (validation.success && validation.data) {
        parsedContent = validation.data;
      }
    } catch {
      // Handled in validation pipeline
    }

    return {
      rawOutput,
      parsedContent,
      provider: "OPENAI",
      model: this.model,
      promptVersion,
      latencyMs,
      inputTokens,
      outputTokens,
      estimatedCost,
    };
  }

  async generateWorksheet(
    context: WorksheetGenerationContext,
  ): Promise<WorksheetGenerationResult> {
    const startTime = Date.now();
    const systemPrompt = WorksheetPromptBuilder.buildSystemPrompt();
    const userPrompt = WorksheetPromptBuilder.buildUserPrompt(context);

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Network error";
      throw new ProviderRequestError(
        `OpenAI connection failed: ${msg}`,
        true,
        undefined,
        { cause: err },
      );
    }

    if (!response.ok) {
      let errorBody = "";
      try {
        errorBody = await response.text();
      } catch {
        // ignore
      }
      const retryable =
        response.status === 408 ||
        response.status === 409 ||
        response.status === 425 ||
        response.status === 429 ||
        response.status >= 500;
      throw new ProviderRequestError(
        `OpenAI API request failed with status ${response.status}: ${errorBody || response.statusText}`,
        retryable,
        response.status,
      );
    }

    const data = await this.readCompletionResponse(response);
    const latencyMs = Math.max(1, Date.now() - startTime);
    const rawOutput = data.choices?.[0]?.message?.content || "{}";
    const inputTokens = data.usage?.prompt_tokens || 0;
    const outputTokens = data.usage?.completion_tokens || 0;

    const estimatedCost =
      (inputTokens / 1_000_000) * 0.15 + (outputTokens / 1_000_000) * 0.6;

    let parsedContent: WorksheetContent | undefined = undefined;
    try {
      const parsed = WorksheetOutputValidator.parseJson(rawOutput);
      const validation = WorksheetOutputValidator.validateSchema(parsed);
      if (validation.success && validation.data) {
        parsedContent = validation.data;
      }
    } catch {
      // Handled in validation pipeline
    }

    return {
      rawOutput,
      parsedContent,
      provider: "OPENAI",
      model: this.model,
      promptVersion: WorksheetPromptBuilder.PROMPT_VERSION,
      latencyMs,
      inputTokens,
      outputTokens,
      estimatedCost,
    };
  }

  async generateQuiz(
    context: QuizGenerationContext,
  ): Promise<QuizGenerationResult> {
    const startTime = Date.now();
    const systemPrompt = QuizPromptBuilder.buildSystemPrompt();
    const userPrompt = QuizPromptBuilder.buildUserPrompt(context);

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Network error";
      throw new ProviderRequestError(
        `OpenAI connection failed: ${msg}`,
        true,
        undefined,
        { cause: err },
      );
    }

    if (!response.ok) {
      let errorBody = "";
      try {
        errorBody = await response.text();
      } catch {
        // ignore
      }
      const retryable =
        response.status === 408 ||
        response.status === 409 ||
        response.status === 425 ||
        response.status === 429 ||
        response.status >= 500;
      throw new ProviderRequestError(
        `OpenAI API request failed with status ${response.status}: ${errorBody || response.statusText}`,
        retryable,
        response.status,
      );
    }

    const data = await this.readCompletionResponse(response);
    const latencyMs = Math.max(1, Date.now() - startTime);
    const rawOutput = data.choices?.[0]?.message?.content || "{}";
    const inputTokens = data.usage?.prompt_tokens || 0;
    const outputTokens = data.usage?.completion_tokens || 0;

    const estimatedCost =
      (inputTokens / 1_000_000) * 0.15 + (outputTokens / 1_000_000) * 0.6;

    let parsedContent: QuizContent | undefined = undefined;
    try {
      const parsed = QuizOutputValidator.parseJson(rawOutput);
      const validation = QuizOutputValidator.validateSchema(parsed);
      if (validation.success && validation.data) {
        parsedContent = validation.data;
      }
    } catch {
      // Handled in validation pipeline
    }

    return {
      rawOutput,
      parsedContent,
      provider: "OPENAI",
      model: this.model,
      promptVersion: QuizPromptBuilder.PROMPT_VERSION,
      latencyMs,
      inputTokens,
      outputTokens,
      estimatedCost,
    };
  }

  async generateHomework(
    context: HomeworkGenerationContext,
  ): Promise<HomeworkGenerationResult> {
    const startTime = Date.now();
    const systemPrompt = HomeworkPromptBuilder.buildSystemPrompt();
    const userPrompt = HomeworkPromptBuilder.buildUserPrompt(context);

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Network error";
      throw new ProviderRequestError(
        `OpenAI connection failed: ${msg}`,
        true,
        undefined,
        { cause: err },
      );
    }

    if (!response.ok) {
      let errorBody = "";
      try {
        errorBody = await response.text();
      } catch {
        // ignore
      }
      const retryable =
        response.status === 408 ||
        response.status === 409 ||
        response.status === 425 ||
        response.status === 429 ||
        response.status >= 500;
      throw new ProviderRequestError(
        `OpenAI API request failed with status ${response.status}: ${errorBody || response.statusText}`,
        retryable,
        response.status,
      );
    }

    const data = await this.readCompletionResponse(response);
    const latencyMs = Math.max(1, Date.now() - startTime);
    const rawOutput = data.choices?.[0]?.message?.content || "{}";
    const inputTokens = data.usage?.prompt_tokens || 0;
    const outputTokens = data.usage?.completion_tokens || 0;

    const estimatedCost =
      (inputTokens / 1_000_000) * 0.15 + (outputTokens / 1_000_000) * 0.6;

    let parsedContent: HomeworkContent | undefined = undefined;
    try {
      const parsed = HomeworkOutputValidator.parseJson(rawOutput);
      const validation = HomeworkOutputValidator.validateSchema(parsed);
      if (validation.success && validation.data) {
        parsedContent = validation.data;
      }
    } catch {
      // Handled in validation pipeline
    }

    return {
      rawOutput,
      parsedContent,
      provider: "OPENAI",
      model: this.model,
      promptVersion: HomeworkPromptBuilder.PROMPT_VERSION,
      latencyMs,
      inputTokens,
      outputTokens,
      estimatedCost,
    };
  }
}
