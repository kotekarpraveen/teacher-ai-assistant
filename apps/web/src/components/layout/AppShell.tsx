import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { MobileNav } from "./MobileNav";

export const AppShell: React.FC = () => {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[var(--app-canvas)] text-[var(--app-text)]">
      <Sidebar />

      <MobileNav
        isOpen={isMobileNavOpen}
        onClose={() => setIsMobileNavOpen(false)}
      />

      <div className="flex min-h-screen min-w-0 flex-col md:pl-[260px]">
        <Header
          onToggleMobileNav={() => setIsMobileNavOpen((prev) => !prev)}
          isMobileNavOpen={isMobileNavOpen}
        />

        <main className="mx-auto w-full min-w-0 max-w-[1600px] flex-1 px-4 py-6 sm:px-6 sm:py-8 xl:px-10">
          <Outlet />
        </main>

        <footer className="px-4 pb-5 text-center text-[11px] text-slate-400 sm:px-6 md:text-left xl:px-10">
          Teacher AI Assistant <span className="px-1.5 text-slate-300">·</span> Thoughtful tools for better teaching
        </footer>
      </div>
    </div>
  );
};
