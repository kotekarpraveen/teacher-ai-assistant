import type { AIProvider } from "../types";
import { MockAIProvider } from "./mockProvider";
import { OpenAIProvider, type OpenAIProviderOptions } from "./openaiProvider";

export interface AIProviderConfig {
  provider?: "MOCK" | "OPENAI" | string;
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

export function createAIProvider(options?: AIProviderConfig): AIProvider {
  const nodeEnv = process.env.NODE_ENV || "development";
  const providerType = (
    options?.provider ??
    process.env.AI_PROVIDER ??
    (nodeEnv === "production" ? "" : "MOCK")
  ).trim().toUpperCase();

  if (providerType === "OPENAI") {
    const apiKey = options?.apiKey || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is required when AI_PROVIDER is set to OPENAI",
      );
    }
    return new OpenAIProvider({
      apiKey,
      model: options?.model || process.env.OPENAI_MODEL || "gpt-4o-mini",
      baseUrl: options?.baseUrl,
    });
  }

  if (providerType === "MOCK") {
    if (nodeEnv === "production") {
      throw new Error("MOCK AI provider is not permitted in production.");
    }
    return new MockAIProvider();
  }

  if (!providerType) {
    throw new Error("AI_PROVIDER must be explicitly configured in production.");
  }

  throw new Error(`Unsupported AI_PROVIDER "${providerType}". Supported providers: OPENAI, MOCK (non-production only).`);
}

let defaultProvider: AIProvider = createAIProvider();

export function getAIProvider(): AIProvider {
  return defaultProvider;
}

export function setAIProvider(provider: AIProvider): void {
  defaultProvider = provider;
}

export { MockAIProvider, OpenAIProvider, type OpenAIProviderOptions };
