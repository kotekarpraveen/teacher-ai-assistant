import type { AIProvider } from "../types";
import { MockAIProvider } from "./mockProvider";
import { OpenAIProvider, type OpenAIProviderOptions } from "./openaiProvider";
import { ResilientAIProvider } from "./resilientProvider";

export interface AIProviderConfig {
  provider?: "MOCK" | "OPENAI" | string;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
  timeoutMs?: number;
  maxAttempts?: number;
  fallbackEnabled?: boolean;
}

export function createAIProvider(options?: AIProviderConfig): AIProvider {
  const providerType = (
    options?.provider ||
    process.env.AI_PROVIDER ||
    "MOCK"
  ).toUpperCase();

  if (providerType === "OPENAI") {
    const apiKey = options?.apiKey || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is required when AI_PROVIDER is set to OPENAI",
      );
    }
    const liveProvider = new OpenAIProvider({
      apiKey,
      model: options?.model || process.env.OPENAI_MODEL || "gpt-4o-mini",
      baseUrl: options?.baseUrl,
      timeoutMs: options?.timeoutMs,
    });
    const fallbackEnabled =
      options?.fallbackEnabled ?? process.env.AI_FALLBACK_ENABLED !== "false";
    const configuredAttempts = Number(
      options?.maxAttempts ?? process.env.AI_PROVIDER_MAX_ATTEMPTS ?? 3,
    );
    const maxAttempts = Number.isFinite(configuredAttempts)
      ? Math.min(3, Math.max(1, Math.floor(configuredAttempts)))
      : 3;

    return new ResilientAIProvider(
      liveProvider,
      fallbackEnabled ? new MockAIProvider() : undefined,
      { maxAttempts },
    );
  }

  return new MockAIProvider();
}

let defaultProvider: AIProvider = createAIProvider();

export function getAIProvider(): AIProvider {
  return defaultProvider;
}

export function setAIProvider(provider: AIProvider): void {
  defaultProvider = provider;
}

export {
  MockAIProvider,
  OpenAIProvider,
  ResilientAIProvider,
  type OpenAIProviderOptions,
};
export { ProviderRequestError } from "./providerError";
