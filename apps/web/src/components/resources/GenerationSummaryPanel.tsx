import React from "react";
import type { GenerationSummaryDTO } from "@teacher-ai/contracts";

interface GenerationSummaryPanelProps {
  summary?: GenerationSummaryDTO | null;
}

export const GenerationSummaryPanel: React.FC<GenerationSummaryPanelProps> = ({ summary }) => {
  if (!summary || summary.status === "UNKNOWN" && summary.source === "UNKNOWN") {
    return (
      <section data-testid="generation-summary" className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        <p className="font-semibold text-slate-800">Generation details unavailable</p>
        <p className="mt-1 text-xs">This resource may have been created before generation tracking was enabled.</p>
      </section>
    );
  }

  const failed = summary.status === "FAILED";
  const pending = summary.status === "PENDING";
  const fallback = summary.source === "SAMPLE_FALLBACK";
  const statusLabel = failed ? "Generation failed" : pending ? "Generation in progress" : "Generation completed";

  return (
    <section
      data-testid="generation-summary"
      aria-live={pending ? "polite" : undefined}
      className={`rounded-xl border px-4 py-3 ${failed ? "border-rose-200 bg-rose-50" : fallback ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span aria-hidden="true">{failed ? "⚠️" : pending ? "⏳" : fallback ? "🧪" : "✨"}</span>
        <p className="text-sm font-semibold text-slate-900">{statusLabel}</p>
        {summary.source === "AI" && <span className="rounded-full border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-800">AI-generated</span>}
        {fallback && <span className="rounded-full border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-900">Sample fallback</span>}
      </div>
      {fallback && (
        <p className="mt-2 text-xs leading-relaxed text-amber-900">
          A sample fallback was used because the AI generation provider was unavailable. Review and adapt this content before sharing it with students.
        </p>
      )}
      {failed && (
        <p className="mt-2 text-xs leading-relaxed text-rose-800">
          Generation did not complete successfully. Check the resource and try generating it again.
        </p>
      )}
      {pending && (
        <p className="mt-2 text-xs leading-relaxed text-slate-700">
          This resource is still being processed. Refresh the page shortly to check its latest status.
        </p>
      )}
      {summary.completedAt && summary.status === "COMPLETED" && (
        <p className="mt-2 text-[11px] text-slate-600">Completed {new Date(summary.completedAt).toLocaleString()}</p>
      )}
    </section>
  );
};
