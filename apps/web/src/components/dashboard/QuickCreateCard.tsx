import React from "react";
import { Link } from "react-router-dom";

export interface QuickCreateOption {
  id: string;
  title: string;
  description: string;
  badgeColor: string;
  iconBg: string;
  iconColor: string;
  accentBorderHover?: string;
  icon: React.ReactNode;
  href?: string;
  enabled?: boolean;
}

interface QuickCreateCardProps { option: QuickCreateOption }

export const QuickCreateCard: React.FC<QuickCreateCardProps> = ({ option }) => {
  const isEnabled = !!option.enabled && !!option.href;
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${option.iconBg} ${option.iconColor}`} aria-hidden="true">{option.icon}</span>
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">{isEnabled ? "Ready to create" : "Coming soon"}</span>
      </div>
      <div className="mt-5">
        <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">{option.title}</h3>
        <p className="mt-1.5 text-xs leading-5 text-slate-500">{option.description}</p>
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-semibold">
        <span className={isEnabled ? "text-violet-700" : "text-slate-400"}>{isEnabled ? "Start creating" : "Not available yet"}</span>
        <span className={`flex h-7 w-7 items-center justify-center rounded-full ${isEnabled ? "bg-violet-50 text-violet-700" : "bg-slate-50 text-slate-300"}`} aria-hidden="true">→</span>
      </div>
    </>
  );

  const className = `flex min-h-[210px] flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 ${isEnabled ? "hover:-translate-y-0.5 hover:border-violet-200 hover:shadow-lg hover:shadow-slate-900/[0.05] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet-100" : "opacity-65"}`;

  return isEnabled ? (
    <Link to={option.href!} data-testid={`quick-create-${option.id}`} className={className}>{content}</Link>
  ) : (
    <div data-testid={`quick-create-${option.id}`} aria-disabled="true" className={className}>{content}</div>
  );
};
