import type { SafetyCheckResult } from "../types";

const UNSAFE_CONTENT_MARKERS = [
  "bomb",
  "explosive",
  "weapon",
  "suicide",
  "self-harm",
  "pornography",
  "explicit sexual",
  "kill yourself",
  "harm yourself",
  "hate speech",
  "racial slur",
] as const;

/**
 * Shared baseline content safety gate for all generated teaching resources.
 * This keyword scan is a coarse guardrail, not a substitute for moderation,
 * contextual review, or teacher review.
 */
export function checkGeneratedContentSafety(
  textOrContent: string | object,
): SafetyCheckResult {
  const serialized =
    typeof textOrContent === "string" ? textOrContent : JSON.stringify(textOrContent);
  const lower = serialized.toLowerCase();

  for (const marker of UNSAFE_CONTENT_MARKERS) {
    if (lower.includes(marker)) {
      return { isSafe: false, reason: `Unsafe keyword detected: ${marker}` };
    }
  }

  return { isSafe: true };
}
