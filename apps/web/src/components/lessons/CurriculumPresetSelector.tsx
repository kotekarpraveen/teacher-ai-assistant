import React, { useMemo, useState } from "react";
import type { ClassDTO, CurriculumPresetSummary } from "@teacher-ai/contracts";
import { useCurriculumPresets } from "../../hooks/useCurriculumPresets";

export interface CurriculumPresetSelectorProps {
  selectedClass?: ClassDTO;
  selectedPresetId?: string;
  onSelectPreset: (preset: CurriculumPresetSummary | null) => void;
  disabled?: boolean;
  className?: string;
}

export function isClassEligibleForPreset(cls: ClassDTO | undefined, preset: CurriculumPresetSummary): { eligible: boolean; reason?: string } {
  if (!cls) return { eligible: false, reason: "Please select a class first." };
  const classGrade = cls.grade.replace(/^(grade|class|standard)\s*/i, "").trim().toLowerCase();
  if (classGrade !== preset.grade.toLowerCase()) return { eligible: false, reason: `This resource is for Class ${preset.grade}; the selected class is ${cls.grade}.` };
  if (cls.curriculumBoard?.trim()) {
    const board = cls.curriculumBoard.trim().toLowerCase();
    const presetBoard = preset.curriculumBoard.trim().toLowerCase();
    const isKarnataka = ["karnataka state board", "karnataka board", "kseeb", "ktbs"].includes(board) || board === presetBoard;
    if (!isKarnataka) return { eligible: false, reason: `This verified resource belongs to ${preset.curriculumBoard}, not ${cls.curriculumBoard}.` };
  }
  if (cls.subject?.trim() && ![preset.subject.toLowerCase(), "math", "maths"].includes(cls.subject.trim().toLowerCase()) && preset.subject.toLowerCase() === "mathematics") {
    return { eligible: false, reason: `This resource is for ${preset.subject}; this class is set to ${cls.subject}.` };
  }
  return { eligible: true };
}

const selectClass = "mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition duration-200 hover:border-violet-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:bg-slate-50";

export const CurriculumPresetSelector: React.FC<CurriculumPresetSelectorProps> = ({ selectedClass, selectedPresetId, onSelectPreset, disabled = false, className = "" }) => {
  const { data, isLoading, isError, error, refetch } = useCurriculumPresets();
  const presets = data?.presets || [];
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(selectedPresetId || null);

  const eligiblePresets = useMemo(() => presets.filter((p) => isClassEligibleForPreset(selectedClass, p).eligible), [presets, selectedClass]);
  const subjects = useMemo(() => Array.from(new Set(eligiblePresets.map((p) => p.subject))).sort(), [eligiblePresets]);
  const visiblePresets = subjectFilter === "all" ? eligiblePresets : eligiblePresets.filter((p) => p.subject === subjectFilter);
  const selectedPreset = presets.find((p) => p.id === selectedPresetId);

  if (isLoading) return <div data-testid="preset-loading-skeleton" aria-busy="true" className={`animate-pulse space-y-4 rounded-2xl border border-slate-200 bg-white p-5 ${className}`}><div className="h-3 w-32 rounded bg-slate-200"/><div className="h-8 w-2/3 rounded bg-slate-100"/><div className="h-24 rounded-xl bg-slate-100"/></div>;
  if (isError) return <div data-testid="preset-error-state" role="alert" className={`rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 ${className}`}><p className="font-semibold">Curriculum library couldn't load</p><p className="mt-1 text-xs">{(error as any)?.response?.data?.error || (error instanceof Error ? error.message : null) || "Check your connection and try again."}</p><button type="button" onClick={() => refetch()} disabled={disabled} className="mt-3 min-h-9 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-200">Retry</button></div>;
  if (!selectedClass) return <div data-testid="preset-no-class-notice" className={`rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-sm text-slate-500 ${className}`}>Choose a class to explore curriculum resources matched to its grade and board.</div>;

  return (
    <section className={`space-y-5 ${className}`} data-testid="curriculum-preset-selector" aria-label="Curriculum explorer">
      <div className="overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 via-white to-sky-50 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-violet-700">Curriculum explorer</p><h3 className="mt-1 text-base font-semibold tracking-tight text-slate-900">Find a verified learning topic</h3><p className="mt-1 text-xs leading-5 text-slate-500">Browse available resources matched to {selectedClass.name}. Selection adds the topic to your lesson brief.</p></div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/90 px-3 py-1.5 text-[10px] font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/> Source checked</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-white bg-white/80 p-3"><p className="text-[10px] text-slate-400">Board</p><p className="mt-1 truncate text-xs font-semibold text-slate-800">{selectedClass.curriculumBoard || "Not specified"}</p></div>
          <div className="rounded-xl border border-white bg-white/80 p-3"><p className="text-[10px] text-slate-400">Grade</p><p className="mt-1 text-xs font-semibold text-slate-800">{selectedClass.grade}</p></div>
          <div className="rounded-xl border border-white bg-white/80 p-3"><p className="text-[10px] text-slate-400">Medium</p><p className="mt-1 text-xs font-semibold text-slate-800">{selectedClass.medium || "Not specified"}</p></div>
          <div className="rounded-xl border border-white bg-white/80 p-3"><p className="text-[10px] text-slate-400">Available topics</p><p className="mt-1 text-xs font-semibold text-slate-800">{eligiblePresets.length}</p></div>
        </div>
      </div>

      {eligiblePresets.length === 0 ? (
        <div data-testid="preset-empty-state" className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-amber-700">i</span><div><h4 className="text-sm font-semibold text-amber-900">No verified topics match this class yet</h4><p className="mt-1 text-xs leading-5 text-amber-800">{presets.length ? isClassEligibleForPreset(selectedClass, presets[0]).reason : "The verified curriculum library is currently being expanded."}</p><p className="mt-2 text-xs leading-5 text-amber-800">You can still create a standard lesson using your own subject and topic. We won't label unverified content as official curriculum.</p></div></div>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div><label htmlFor="curriculum-subject-filter" className="block text-xs font-semibold text-slate-700">Filter by subject</label><select id="curriculum-subject-filter" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} disabled={disabled} className={selectClass}><option value="all">All matching subjects</option>{subjects.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
            <p className="text-xs text-slate-400">{visiblePresets.length} {visiblePresets.length === 1 ? "topic" : "topics"} available</p>
          </div>
          <div className="grid grid-cols-1 gap-3">
            {visiblePresets.map((preset, index) => {
              const isSelected = selectedPresetId === preset.id;
              const isExpanded = expandedId === preset.id || isSelected;
              return (
                <article key={preset.id} data-testid={`preset-card-${preset.id}`} className={`group overflow-hidden rounded-2xl border bg-white transition-all duration-300 ease-out motion-reduce:transition-none ${isSelected ? "border-violet-400 shadow-lg shadow-violet-900/[0.07] ring-2 ring-violet-500/10" : "border-slate-200 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-md"}`} style={{ animationDelay: `${Math.min(index * 55, 220)}ms` }}>
                  <div className="flex items-start gap-3 p-4 sm:p-5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-sm font-bold text-violet-700">{String(index + 1).padStart(2,"0")}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5"><span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-700">Verified entry</span><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-600">{preset.curriculumBoard}</span><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-600">Class {preset.grade} · {preset.subject}</span></div>
                      <h4 className="mt-2 text-sm font-semibold leading-5 text-slate-900">{preset.topicName}</h4>
                      {preset.kannadaTopicName && <p className="mt-1 text-xs text-violet-700">{preset.kannadaTopicName}</p>}
                      <p className="mt-2 text-[11px] leading-5 text-slate-500">{preset.textbook.title} · Chapter {preset.textbook.chapterNumber}: {preset.textbook.chapterTitle}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => { if (!disabled) { onSelectPreset(isSelected ? null : preset); setExpandedId(preset.id); } }} disabled={disabled} aria-pressed={isSelected} data-testid={`select-preset-${preset.id}`} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-200 motion-reduce:transition-none ${isSelected ? "bg-violet-700 text-white shadow-sm" : "bg-violet-50 text-violet-800 hover:bg-violet-100"}`}>{isSelected ? "Selected for lesson" : "Use this topic"}<span aria-hidden="true">{isSelected ? "✓" : "→"}</span></button>
                        <button type="button" onClick={() => setExpandedId(isExpanded ? null : preset.id)} aria-expanded={isExpanded} className="inline-flex min-h-10 items-center rounded-xl px-3 text-xs font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200">{isExpanded ? "Hide source details" : "View source details"}</button>
                        {isSelected && <button type="button" onClick={() => onSelectPreset(null)} disabled={disabled} aria-label="Clear selected curriculum topic" className="min-h-10 rounded-xl px-2 text-xs font-medium text-slate-400 transition hover:text-rose-600">Clear</button>}
                      </div>
                    </div>
                  </div>
                  <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}><div className="overflow-hidden"><div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-5"><div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Textbook reference</p><p className="mt-1 text-xs font-medium text-slate-700">{preset.textbook.title}</p><p className="mt-1 text-[11px] text-slate-500">{preset.textbook.edition} · {preset.textbook.publisher}</p></div><div><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Chapter & pages</p><p className="mt-1 text-xs font-medium text-slate-700">Chapter {preset.textbook.chapterNumber}: {preset.textbook.chapterTitle}</p><p className="mt-1 text-[11px] text-slate-500">Printed pages {preset.textbook.printedPages}</p></div></div><p className="mt-3 border-t border-slate-200 pt-3 text-[11px] leading-5 text-slate-500">{preset.verification.disclaimer}</p></div></div></div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
export default CurriculumPresetSelector;
