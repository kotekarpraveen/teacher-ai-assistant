import React from "react";
import { Link, useLocation } from "react-router-dom";
import { workspaceNavItems, createNavItems } from "./navItems";

type NavItem = {
  name: string;
  href: string;
  icon: (props: React.SVGProps<SVGSVGElement>) => React.JSX.Element;
};

export const Sidebar: React.FC = () => {
  const location = useLocation();

  const renderNavLink = (item: NavItem) => {
    const isActive =
      location.pathname === item.href ||
      (item.href !== "/dashboard" && location.pathname.startsWith(item.href + "/"));
    const Icon = item.icon;

    return (
      <Link
        key={item.name}
        to={item.href}
        aria-current={isActive ? "page" : undefined}
        className={`group flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827] ${
          isActive
            ? "bg-white text-[#25134f] shadow-sm"
            : "text-slate-300 hover:bg-white/[0.08] hover:text-white"
        }`}
      >
        <Icon
          className={`h-[18px] w-[18px] flex-shrink-0 transition-colors ${
            isActive ? "text-violet-700" : "text-slate-400 group-hover:text-violet-200"
          }`}
          aria-hidden="true"
        />
        <span>{item.name}</span>
        {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-600" aria-hidden="true" />}
      </Link>
    );
  };

  return (
    <aside
      className="hidden md:flex md:w-[260px] md:fixed md:inset-y-0 md:flex-col bg-[#111827] text-slate-100 border-r border-white/[0.06] z-30 select-none"
      aria-label="Main Navigation"
    >
      <Link to="/dashboard" className="flex h-[76px] items-center gap-3 border-b border-white/[0.07] px-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-300">
        <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-gradient-to-br from-violet-500 to-violet-700 text-white text-lg font-bold shadow-lg shadow-violet-950/30">
          T
        </span>
        <span className="min-w-0">
          <span className="block text-[14px] font-semibold tracking-tight text-white">Teacher AI</span>
          <span className="mt-0.5 block text-[11px] text-slate-400">Teaching workspace</span>
        </span>
      </Link>

      <div className="flex-1 space-y-7 overflow-y-auto px-4 py-7">
        <section aria-labelledby="workspace-nav-heading">
          <div id="workspace-nav-heading" className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            Workspace
          </div>
          <nav className="mt-3 space-y-1.5" aria-label="Workspace Links">
            {workspaceNavItems.map(renderNavLink)}
          </nav>
        </section>

        <section aria-labelledby="create-nav-heading">
          <div className="flex items-center justify-between px-3">
            <div id="create-nav-heading" className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
              Create resources
            </div>
            <span className="rounded-full border border-violet-400/20 bg-violet-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-violet-200">
              AI
            </span>
          </div>
          <nav className="mt-3 space-y-1.5" aria-label="Create Resource Links">
            {createNavItems.map(renderNavLink)}
          </nav>
        </section>
      </div>

      <div className="border-t border-white/[0.07] p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-3 py-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-300" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 4 4L19 6" />
            </svg>
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] font-medium text-slate-200">Your workspace</span>
            <span className="mt-0.5 block text-[10px] text-slate-500">Ready for teaching</span>
          </span>
        </div>
      </div>
    </aside>
  );
};
