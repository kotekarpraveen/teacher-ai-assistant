import React from "react";
import { Link } from "react-router-dom";
import { useContentList } from "../../hooks/useContent";
import { EmptyState } from "../common/EmptyState";
import {
  getResourceDetailRoute,
  getResourceTypeLabel,
  getResourceTypeIcon,
  getResourceTypeColor,
} from "../../utils/resourceRoutes";

export const RecentResources: React.FC = () => {
  const { data, isLoading } = useContentList({ pageSize: 4, sort: "updatedAt_desc" });
  const items = data?.items || [];

  return (
    <section aria-labelledby="recent-resources-heading" className="mt-10">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">Your work</p>
          <h2 id="recent-resources-heading" className="mt-1 text-xl font-semibold tracking-tight text-slate-950">Recently updated</h2>
          <p className="mt-1 text-sm text-slate-500">Pick up where you left off with your teaching resources.</p>
        </div>
        {items.length > 0 && <Link to="/library" data-testid="view-all-library-btn" className="inline-flex min-h-9 items-center gap-2 self-start text-xs font-semibold text-violet-700 hover:text-violet-900 focus-visible:underline sm:self-auto">Browse resource library <span aria-hidden="true">→</span></Link>}
      </div>

      {isLoading ? (
        <div role="status" aria-label="Loading recent resources" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({length:4}).map((_,i)=><div key={i} className="min-h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"><div className="h-5 w-20 rounded bg-slate-100"/><div className="mt-5 h-4 w-3/4 rounded bg-slate-200"/><div className="mt-3 h-3 w-1/2 rounded bg-slate-100"/></div>)}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-3">
          <EmptyState title="Your resource library is ready" description="Lesson plans, worksheets, quizzes and homework you create will appear here." actionText="Create a lesson" actionDisabled={false} onAction={()=>{window.location.href="/create/lesson";}}/>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {items.map((item)=>{
            const typeColor=getResourceTypeColor(item.type);
            const detailRoute=getResourceDetailRoute(item.type,item.resourceId);
            const typeLabel=getResourceTypeLabel(item.type);
            const typeIcon=getResourceTypeIcon(item.type);
            return (
              <article key={item.id} data-testid={`recent-resource-item-${item.id}`} className="group flex min-w-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-violet-200 hover:shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${typeColor.bg} ${typeColor.text} ${typeColor.border}`}><span aria-hidden="true">{typeIcon}</span>{typeLabel}</span>
                  {item.class && <span className="max-w-[110px] truncate text-[10px] font-medium text-slate-400">{item.class.name}</span>}
                </div>
                <Link to={detailRoute} className="mt-4 line-clamp-2 text-sm font-semibold leading-5 text-slate-900 transition-colors group-hover:text-violet-700 focus-visible:underline">{item.title}</Link>
                <p className="mt-1 line-clamp-1 text-xs text-slate-500">{item.subject} · {item.topic}</p>
                <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 mt-4 text-[10px] text-slate-400">
                  <span>{new Date(item.updatedAt).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</span>
                  <Link to={detailRoute} className="font-semibold text-violet-700 hover:text-violet-900">Open →</Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
