import React from "react";
import type { LessonProvenance } from "@teacher-ai/contracts";

export interface CurriculumProvenanceCardProps {
  provenance?: LessonProvenance;
  className?: string;
}

const formatInspectionDate = (value: string | null | undefined): string | null => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
};

export const CurriculumProvenanceCard: React.FC<CurriculumProvenanceCardProps> = ({
  provenance,
  className = "",
}) => {
  const isVerified = provenance?.verificationStatus === "VERIFIED";
  const inspectionDate = formatInspectionDate(provenance?.verifiedAt);

  return (
    <section
      data-testid="curriculum-provenance-card"
      aria-label="Curriculum provenance and source verification"
      className={`bg-white p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-subtle space-y-4 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Curriculum provenance
          </span>
          <h4 className="text-base font-bold text-slate-900 mt-0.5">
            {provenance?.curriculumBoard || "Curriculum board not recorded"}
          </h4>
        </div>
        {isVerified ? (
          <span
            data-testid="provenance-verified-badge"
            className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
          >
            <span aria-hidden="true">✓</span>
            <span>Source verified</span>
          </span>
        ) : (
          <span
            data-testid="provenance-unverified-badge"
            className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200"
          >
            Source not verified
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
        <div className="space-y-1">
          <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
            Textbook reference
          </span>
          <p className="text-slate-900 font-medium leading-relaxed">
            {provenance?.textbook || "Not recorded"}
          </p>
          <p className="text-slate-500">{provenance?.edition || "Edition not recorded"}</p>
        </div>

        <div className="space-y-1">
          <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
            Chapter and printed pages
          </span>
          <p className="text-slate-900 font-medium">
            {provenance?.chapter || "Chapter not recorded"}
          </p>
          <p className="text-slate-500">
            Printed pages: {provenance?.printedPages || "Not recorded"}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs space-y-1">
        <span className="font-semibold text-slate-700 uppercase tracking-wider text-[10px]">
          Source evidence
        </span>
        <p className="leading-relaxed text-slate-600">
          {provenance?.sourceEvidence || "No source evidence has been attached to this resource."}
        </p>
        <p className="text-slate-500">
          Source inspection date: {inspectionDate || "Not recorded"}
        </p>
      </div>

      <div
        data-testid="provenance-disclaimer-notice"
        className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/70 text-[11px] text-slate-600 leading-relaxed"
      >
        <span className="font-semibold text-slate-700 mr-1.5">Important:</span>
        This is an independent teacher-support resource. A verified source means the recorded
        curriculum reference was checked; it does not mean this resource is officially published,
        endorsed, or approved by the relevant education board or textbook publisher. Teachers
        should review generated material before classroom use.
      </div>
    </section>
  );
};

export default CurriculumProvenanceCard;
