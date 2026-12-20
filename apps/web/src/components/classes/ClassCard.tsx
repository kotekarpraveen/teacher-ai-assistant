import React from "react";
import { Link } from "react-router-dom";
import type { ClassDTO } from "@teacher-ai/contracts";

interface ClassCardProps { classItem: ClassDTO }

export const ClassCard: React.FC<ClassCardProps> = ({ classItem }) => (
  <Link to={`/classes/${classItem.id}`} className="group flex min-h-[220px] flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-lg hover:shadow-slate-900/[0.05] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-100 sm:p-6">
    <div className="flex items-start justify-between gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M3 20V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14M3 20h18M8 8h8M8 12h8M8 16h4"/></svg>
      </span>
      <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-600">Grade {classItem.grade}</span>
    </div>
    <div className="mt-5 min-w-0">
      <h3 className="break-words text-base font-semibold tracking-tight text-slate-900 transition-colors group-hover:text-violet-700">{classItem.name}</h3>
      <p className="mt-1 text-xs text-slate-500">{classItem.section ? `Section ${classItem.section}` : "Section not assigned"}</p>
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      {classItem.curriculumBoard && <span className="rounded-lg bg-violet-50 px-2.5 py-1.5 text-[11px] font-medium text-violet-700">{classItem.curriculumBoard}</span>}
      {classItem.academicYear && <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-600">{classItem.academicYear}</span>}
      {classItem.medium && <span className="rounded-lg bg-sky-50 px-2.5 py-1.5 text-[11px] font-medium text-sky-700">{classItem.medium} medium</span>}
      {classItem.subject && <span className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700">{classItem.subject}</span>}
    </div>
    <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-semibold text-slate-500 group-hover:text-violet-700">
      <span>Open classroom</span><span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 text-slate-500 transition group-hover:bg-violet-50 group-hover:text-violet-700" aria-hidden="true">→</span>
    </div>
  </Link>
);
