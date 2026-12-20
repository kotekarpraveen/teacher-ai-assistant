import React from "react";
import { QuickCreateCard, type QuickCreateOption } from "./QuickCreateCard";

const quickCreateOptions: QuickCreateOption[] = [
  {
    id: "lesson", title: "Lesson plan",
    description: "Build a structured lesson with outcomes, explanations, activities and a clear teaching sequence.",
    badgeColor: "", iconBg: "bg-violet-50", iconColor: "text-violet-700",
    href: "/create/lesson", enabled: true,
    icon: <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M3 5.5A2.5 2.5 0 0 1 5.5 3H20v16H5.5A2.5 2.5 0 0 0 3 21.5v-16Z"/><path strokeLinecap="round" strokeLinejoin="round" d="M3 17.5A2.5 2.5 0 0 1 5.5 15H20M8 7h8M8 10h6"/></svg>,
  },
  {
    id: "worksheet", title: "Worksheet",
    description: "Prepare printable practice with varied question types, instructions and answer keys.",
    badgeColor: "", iconBg: "bg-sky-50", iconColor: "text-sky-700",
    href: "/create/worksheet", enabled: true,
    icon: <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path strokeLinecap="round" strokeLinejoin="round" d="M14 3v5h5M9 13h6M9 17h6"/></svg>,
  },
  {
    id: "quiz", title: "Quiz & assessment",
    description: "Create checks for understanding and assessments matched to a lesson topic.",
    badgeColor: "", iconBg: "bg-amber-50", iconColor: "text-amber-700",
    href: "/create/quiz", enabled: true,
    icon: <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path strokeLinecap="round" strokeLinejoin="round" d="M9.5 9a2.6 2.6 0 1 1 4.4 1.9c-1.1.9-1.9 1.2-1.9 2.6M12 17h.01"/></svg>,
  },
  {
    id: "homework", title: "Homework",
    description: "Set purposeful take-home tasks with clear instructions and student-friendly expectations.",
    badgeColor: "", iconBg: "bg-emerald-50", iconColor: "text-emerald-700",
    href: "/create/homework", enabled: true,
    icon: <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M8 4h8M9 3h6a2 2 0 0 1 2 2v1H7V5a2 2 0 0 1 2-2ZM7 6H5v15h14V6h-2"/><path strokeLinecap="round" strokeLinejoin="round" d="m8 13 2.5 2.5L16 10"/></svg>,
  },
];

export const QuickCreateGrid: React.FC = () => (
  <section aria-labelledby="quick-create-heading" className="mt-8">
    <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-700">Create something</p>
        <h2 id="quick-create-heading" className="mt-1 text-xl font-semibold tracking-tight text-slate-950">Your teaching tools</h2>
        <p className="mt-1 text-sm text-slate-500">Choose a resource and turn your teaching idea into a classroom-ready draft.</p>
      </div>
    </div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {quickCreateOptions.map((option) => <QuickCreateCard key={option.id} option={option} />)}
    </div>
  </section>
);
