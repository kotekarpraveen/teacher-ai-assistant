import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getClasses } from "../api/classes.api";
import { ClassList } from "../components/classes/ClassList";
import { ClassesEmptyState } from "../components/classes/ClassesEmptyState";
import { Button } from "../components/ui/Button";

export default function Classes() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["classes"],
    queryFn: getClasses,
  });
  const classes = data?.classes || [];

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <section className="relative overflow-hidden rounded-[26px] border border-[var(--app-border)] bg-[var(--app-surface)] p-5 shadow-sm sm:p-7 lg:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[34px] border-violet-50" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-700">Your classrooms</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--app-text)] sm:text-3xl">Classes & curriculum</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Keep each class organised around its grade, board and academic year. Your class context helps keep teaching resources connected.</p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="rounded-lg border border-[var(--app-border)] bg-slate-50 px-3 py-1.5"><strong className="text-[var(--app-text)]">{isLoading ? "—" : classes.length}</strong> {classes.length === 1 ? "class" : "classes"}</span>
              <span className="rounded-lg border border-[var(--app-border)] bg-slate-50 px-3 py-1.5">Classroom workspace</span>
            </div>
          </div>
          <Link to="/classes/new" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white shadow-sm shadow-violet-600/20 transition hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-200">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14"/></svg>
            Create a class
          </Link>
        </div>
      </section>

      {isLoading && <div role="status" aria-label="Loading classes" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({length:3}).map((_,i)=><div key={i} className="min-h-52 animate-pulse rounded-2xl border border-[var(--app-border)] bg-[var(--app-surface)] p-6"><div className="h-4 w-24 rounded bg-slate-100"/><div className="mt-5 h-6 w-2/3 rounded bg-slate-200"/><div className="mt-3 h-4 w-1/2 rounded bg-slate-100"/></div>)}</div>}

      {isError && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center"><p className="text-sm font-semibold text-rose-800">We couldn’t load your classes.</p><p className="mt-1 text-xs text-rose-700">{(error as any)?.response?.data?.error || "Please try again."}</p><Button type="button" variant="danger" size="sm" onClick={()=>refetch()} className="mt-4 min-h-10">Try again</Button></div>}

      {!isLoading && !isError && (classes.length === 0 ? <ClassesEmptyState/> : <section aria-label="Your classes"><div className="mb-4 flex items-center justify-between"><h2 className="text-sm font-semibold text-[var(--app-text)]">All classes</h2><span className="text-xs text-slate-400">Recently created and updated</span></div><ClassList classes={classes}/></section>)}
    </div>
  );
}
