import React from "react";
import type { ResourceProvenance } from "@teacher-ai/contracts";

export interface ResourceProvenancePanelProps {
  provenance?: ResourceProvenance | null;
}

export const ResourceProvenancePanel: React.FC<ResourceProvenancePanelProps> = ({
  provenance,
}) => {
  // Older saved resources and API fixtures may not yet contain provenance.
  // Missing metadata must never be presented as verified.
  if (!provenance) {
    return (
      <section
        className="rounded-2xl border border-amber-200 bg-white p-5 sm:p-6 shadow-xs space-y-3"
        data-testid="resource-provenance"
        aria-labelledby="resource-provenance-title"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="resource-provenance-title" className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Source & Verification
            </h3>
            <p className="mt-1 text-sm text-slate-700">
              Source details are not available for this saved resource.
            </p>
          </div>
          <span
            data-testid="source-verification-status"
            className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800"
          >
            Source: Not yet verified
          </span>
        </div>
        <p className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-sm leading-relaxed text-amber-900">
          No source evidence is recorded. Check the original curriculum material before relying on this resource.
        </p>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">Generated content review</span>
            <span className="text-xs font-bold text-amber-800">Not yet teacher reviewed</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Review questions and answers before classroom use.
          </p>
        </div>
      </section>
    );
  }

  const isSourceVerified = provenance.sourceVerificationStatus === "VERIFIED";
  const isTeacherReviewed = provenance.generatedContentReviewStatus === "TEACHER_REVIEWED";

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
      data-testid="resource-provenance"
      aria-labelledby="resource-provenance-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="resource-provenance-title" className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Source & Verification
          </h3>
          <p className="mt-1 text-sm text-slate-700">
            Evidence about the curriculum source and the review status of this generated resource.
          </p>
        </div>
        <span
          data-testid="source-verification-status"
          className={`rounded-full border px-3 py-1 text-xs font-bold ${
            isSourceVerified
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          Source: {isSourceVerified ? "Verified" : "Not yet verified"}
        </span>
      </div>

      {isSourceVerified ? (
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-slate-500">Textbook</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">{provenance.textbook || "Not recorded"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Edition</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">{provenance.edition || "Not recorded"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Chapter</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">{provenance.chapter || "Not recorded"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Printed pages</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">{provenance.printedPages || "Not recorded"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Source inspected</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">{provenance.sourceInspectedAt || "Date not recorded"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Curriculum board</dt>
            <dd className="mt-0.5 font-semibold text-slate-800">{provenance.curriculumBoard || "Not recorded"}</dd>
          </div>
        </dl>
      ) : (
        <p className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 text-sm leading-relaxed text-amber-900">
          {provenance.sourceEvidence || "No source evidence is recorded. Check the original curriculum material before relying on this resource."}
        </p>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700">Generated content review</span>
          <span className={`text-xs font-bold ${isTeacherReviewed ? "text-emerald-700" : "text-amber-800"}`}>
            {isTeacherReviewed ? "Teacher reviewed" : "Not yet teacher reviewed"}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-600">
          {isTeacherReviewed
            ? "A teacher has marked this resource as reviewed."
            : "A verified textbook source does not mean these AI-generated questions or answers have been verified. Review them before classroom use."}
        </p>
      </div>

      <p className="text-xs leading-relaxed text-slate-500">{provenance.disclaimer}</p>
    </section>
  );
};

export default ResourceProvenancePanel;
