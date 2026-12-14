import { randomBytes } from "node:crypto";

const nodeEnv = process.env.NODE_ENV || "development";
const configuredJwtSecret = process.env.JWT_SECRET?.trim();

if (nodeEnv === "production" && !configuredJwtSecret) {
  throw new Error("JWT_SECRET must be set to a strong, unique secret in production.");
}

export const config = {
  // Never use a predictable, hard-coded signing secret. Development gets an
  // ephemeral secret; production must provide one through the environment.
  jwtSecret: configuredJwtSecret || randomBytes(32).toString("hex"),
  nodeEnv,
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  aiProvider: process.env.AI_PROVIDER || "MOCK",
  openaiApiKey: process.env.OPENAI_API_KEY,
  openaiModel: process.env.OPENAI_MODEL || "gpt-4o-mini",
};
