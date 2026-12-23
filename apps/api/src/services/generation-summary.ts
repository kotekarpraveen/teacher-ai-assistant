import type { GenerationSummaryDTO } from "@teacher-ai/contracts";

interface GenerationRequestSummaryInput {
  status?: string | null;
  outputMetadata?: unknown;
  completedAt?: Date | string | null;
}

export function toGenerationSummary(
  request?: GenerationRequestSummaryInput | null,
): GenerationSummaryDTO {
  if (!request) {
    return { status: "UNKNOWN", source: "UNKNOWN", completedAt: null };
  }

  const metadata =
    request.outputMetadata && typeof request.outputMetadata === "object"
      ? (request.outputMetadata as Record<string, unknown>)
      : undefined;
  const fallbackUsed = metadata?.fallbackUsed;
  const status =
    request.status === "PENDING" || request.status === "COMPLETED" || request.status === "FAILED"
      ? request.status
      : "UNKNOWN";

  return {
    status,
    source:
      typeof fallbackUsed === "boolean"
        ? fallbackUsed ? "SAMPLE_FALLBACK" : "AI"
        : "UNKNOWN",
    completedAt:
      request.completedAt instanceof Date
        ? request.completedAt.toISOString()
        : request.completedAt || null,
  };
}
