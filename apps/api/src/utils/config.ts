import { randomBytes } from "node:crypto";

const nodeEnv = process.env.NODE_ENV || "development";
const configuredJwtSecret = process.env.JWT_SECRET?.trim();
const isProduction = nodeEnv === "production";
const insecureJwtSecrets = new Set([
  "secret",
  "changeme",
  "change-me",
  "your-secret-key",
  "replace-me",
  "replace-with-a-unique-random-secret-of-at-least-32-bytes",
]);

if (isProduction) {
  if (!configuredJwtSecret) {
    throw new Error("JWT_SECRET must be set to a strong, unique secret in production.");
  }
  if (Buffer.byteLength(configuredJwtSecret, "utf8") < 32 || insecureJwtSecrets.has(configuredJwtSecret.toLowerCase())) {
    throw new Error("JWT_SECRET must contain at least 32 bytes and must not be a placeholder or common secret.");
  }
}

const configuredOrigins = (process.env.CORS_ALLOWED_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const config = {
  // Development gets an ephemeral secret; production must provide a strong secret.
  jwtSecret: configuredJwtSecret || randomBytes(32).toString("hex"),
  nodeEnv,
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  allowedOrigins: [...new Set([process.env.FRONTEND_URL || "http://localhost:5173", ...configuredOrigins])],
  aiProvider: process.env.AI_PROVIDER || (isProduction ? "" : "MOCK"),
  openaiApiKey: process.env.OPENAI_API_KEY,
  openaiModel: process.env.OPENAI_MODEL || "gpt-4o-mini",
};
