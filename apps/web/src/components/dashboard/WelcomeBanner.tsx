import React from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";
import { Badge } from "../common/Badge";

export const WelcomeBanner: React.FC = () => {
  const { user, profile } = useAuthStore();
  const displayName = profile?.displayName || user?.email?.split("@")[0] || "Teacher";
  const nameParts = displayName.trim().split(/\s+/).filter(Boolean);
  const honorifics = new Set(["mr.", "mr", "mrs.", "mrs", "ms.", "ms", "miss", "dr.", "dr", "prof.", "prof"]);
  const firstName = (honorifics.has((nameParts[0] || "").toLowerCase()) ? nameParts[1] : nameParts[0]) || "Teacher";
  const initial = firstName.charAt(0).toUpperCase() || "T";

  return (
    <section aria-labelledby="welcome-heading" className="relative isolate overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-sm">
      <div className="absolute inset-y-0 right-0 -z-10 hidden w-[48%] bg-gradient-to-bl from-violet-50 via-indigo-50/70 to-white lg:block" aria-hidden="true" />
      <div className="absolute -right-16 -top-24 -z-10 h-64 w-64 rounded-full border-[36px] border-violet-100/50" aria-hidden="true" />
      <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-center lg:p-9">
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-violet-700">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-600" /> Your teaching workspace
            </span>
            {profile?.curriculumBoard && <Badge variant="primary">{profile.curriculumBoard}</Badge>}
          </div>
          <h1 id="welcome-heading" className="max-w-2xl text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl lg:text-[34px] lg:leading-[1.18]">
            Good to see you, {firstName}.
            <span className="mt-1 block text-slate-500">Let’s make today’s teaching easier.</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">
            Plan engaging lessons, prepare classroom resources and keep your teaching work organised in one place.
          </p>
          <div className="mt-6 flex flex-col gap-3 min-[420px]:flex-row">
            <Link to="/create/lesson" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white shadow-sm shadow-violet-600/20 transition hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-300">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" /></svg>
              Create a lesson
            </Link>
            <Link to="/classes" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-100">
              Manage my classes
            </Link>
          </div>
        </div>
        <div className="relative hidden lg:block">
          <div className="rounded-2xl border border-white bg-white/80 p-5 shadow-lg shadow-indigo-900/[0.06] backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Teaching profile</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">Personalised</span>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-lg font-semibold text-white shadow-md shadow-violet-500/20">{initial}</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{displayName}</p>
                <p className="mt-0.5 truncate text-xs text-slate-500">{profile?.teachingRole || "Teacher workspace"}</p>
                {profile?.experienceLevel && <span className="mt-2 inline-flex rounded-full bg-sage-50 px-2.5 py-1 text-[11px] font-medium text-sage-800">{profile.experienceLevel} exp</span>}
              </div>
            </div>
            {profile?.subjects?.length ? (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Your subjects</p>
                <div className="flex flex-wrap gap-2">{profile.subjects.slice(0, 4).map((subject) => <span key={subject} className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700">{subject}</span>)}</div>
              </div>
            ) : (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-xs leading-5 text-slate-500">Complete your teaching profile to personalise generated resources.</p>
                <Link to="/profile" className="mt-2 inline-flex text-xs font-semibold text-violet-700 hover:text-violet-900">Complete profile →</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
