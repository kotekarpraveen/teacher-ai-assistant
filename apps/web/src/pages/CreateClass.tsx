import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateClassRequest } from "@teacher-ai/contracts";
import { createClass } from "../api/classes.api";
import { ClassForm } from "../components/classes/ClassForm";

export default function CreateClass() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState("");
  const createMutation = useMutation({
    mutationFn: createClass,
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      navigate(`/classes/${res.class.id}`);
    },
    onError: (err: any) => setServerError(err?.response?.data?.error || "We couldn’t create this class. Please review the details and try again."),
  });
  const handleSubmit = async (data: CreateClassRequest) => {
    setServerError("");
    await createMutation.mutateAsync(data);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/classes" className="font-medium hover:text-violet-700">Classes</Link><span aria-hidden="true">/</span><span className="text-[var(--app-text)]">New class</span>
      </nav>
      <section className="overflow-hidden rounded-[26px] border border-[var(--app-border)] bg-[var(--app-surface)] shadow-sm">
        <div className="relative overflow-hidden border-b border-[var(--app-border)] bg-gradient-to-br from-white via-white to-violet-50/80 px-5 py-7 sm:px-8 sm:py-8">
          <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[26px] border-violet-100/60" aria-hidden="true"/>
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-[var(--app-surface)]/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-700"><span className="h-1.5 w-1.5 rounded-full bg-violet-600"/> Classroom setup</span>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[var(--app-text)] sm:text-3xl">Create a new class</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Set up a classroom space to organise lessons, worksheets, quizzes and homework around the same teaching context.</p>
          </div>
        </div>
        <div className="p-5 sm:p-8">
          {serverError && <div role="alert" className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{serverError}</div>}
          <ClassForm onSubmit={handleSubmit} onCancel={()=>navigate("/classes")} submitLabel="Create class" isSubmitting={createMutation.isPending}/>
        </div>
      </section>
    </div>
  );
}
