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

const frontendUrl = process.env.FRONTEND_URL?.trim() || (isProduction ? "" : "http://localhost:5173");
const configuredOrigins = (process.env.CORS_ALLOWED_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (isProduction) {
  if (!frontendUrl) {
    throw new Error("FRONTEND_URL must be explicitly configured in production.");
  }
  const originsToValidate = [frontendUrl, ...configuredOrigins];
  for (const origin of originsToValidate) {
    let parsed: URL;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`Invalid browser origin configured: "${origin}".`);
    }
    if (!["https:", "http:"].includes(parsed.protocol) || parsed.origin !== origin || parsed.username || parsed.password) {
      throw new Error(`Browser origins must be exact HTTP(S) origins without paths or credentials: "${origin}".`);
    }
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost") {
      throw new Error("Production browser origins must use HTTPS.");
    }
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      throw new Error("Localhost origins are not permitted in production.");
    }
  }
}

export const config = {
  // Development gets an ephemeral secret; production must provide a strong secret.
  jwtSecret: configuredJwtSecret || randomBytes(32).toString("hex"),
  nodeEnv,
  frontendUrl,
  allowedOrigins: [...new Set([frontendUrl, ...configuredOrigins].filter(Boolean))],
  aiProvider: process.env.AI_PROVIDER || (isProduction ? "" : "MOCK"),
  openaiApiKey: process.env.OPENAI_API_KEY,
  openaiModel: process.env.OPENAI_MODEL || "gpt-4o-mini",
};
