import type { GenerationSummaryDTO } from "@teacher-ai/contracts";

interface GenerationRequestSummaryInput {
  status?: string | null;
  provider?: string | null;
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
      fallbackUsed === true || request.provider === "MOCK" || request.provider === "MOCK_FALLBACK"
        ? "SAMPLE_FALLBACK"
        : fallbackUsed === false
          ? "AI"
          : "UNKNOWN",
    completedAt:
      request.completedAt instanceof Date
        ? request.completedAt.toISOString()
        : request.completedAt || null,
  };
}
