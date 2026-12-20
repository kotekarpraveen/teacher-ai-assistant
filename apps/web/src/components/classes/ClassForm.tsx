import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CreateClassSchema,
  type CreateClassRequest,
} from "@teacher-ai/contracts";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";

interface ClassFormProps {
  initialValues?: Partial<CreateClassRequest>;
  onSubmit: (data: CreateClassRequest) => Promise<void>;
  onCancel: () => void;
  submitLabel?: string;
  isSubmitting?: boolean;
}

const fieldClass =
  "min-h-[48px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";

export const ClassForm: React.FC<ClassFormProps> = ({
  initialValues,
  onSubmit,
  onCancel,
  submitLabel = "Save Class",
  isSubmitting = false,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateClassRequest>({
    resolver: zodResolver(CreateClassSchema),
    defaultValues: {
      name: initialValues?.name || "",
      grade: initialValues?.grade || "",
      section: initialValues?.section || "",
      curriculumBoard: initialValues?.curriculumBoard || "",
      academicYear: initialValues?.academicYear || "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-7">
      <section className="space-y-4" aria-labelledby="class-identity-heading">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-sm font-semibold text-violet-700">01</span>
          <div>
            <h2 id="class-identity-heading" className="text-sm font-semibold text-slate-900">Class identity</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Give this classroom a name that is easy to recognise in your workspace.</p>
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <Input
            id="class-name"
            label="Class name"
            placeholder="e.g. Grade 7 · Mathematics · Section A"
            error={errors.name?.message}
            disabled={isSubmitting}
            {...register("name")}
          />
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="curriculum-context-heading">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sm font-semibold text-sky-700">02</span>
          <div>
            <h2 id="curriculum-context-heading" className="text-sm font-semibold text-slate-900">Academic context</h2>
            <p className="mt-1 text-xs leading-5 text-slate-500">Set the board and grade so teaching resources can be organised consistently.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 sm:p-5">
          <div>
            <label htmlFor="class-board" className="mb-2 block text-xs font-semibold text-slate-700">Curriculum board</label>
            <select id="class-board" className={fieldClass} disabled={isSubmitting} {...register("curriculumBoard")}>
              <option value="">Select a board</option>
              <option value="CBSE">CBSE</option>
              <option value="Karnataka State Board">Karnataka State Board</option>
              <option value="ICSE">ICSE</option>
              <option value="Other">Other</option>
            </select>
            {errors.curriculumBoard?.message && <p className="mt-1.5 text-xs text-rose-600">{errors.curriculumBoard.message}</p>}
          </div>
          <div>
            <Input
              id="class-grade"
              label="Grade / Standard"
              placeholder="e.g. Class 7"
              error={errors.grade?.message}
              disabled={isSubmitting}
              {...register("grade")}
            />
          </div>
          <div>
            <Input
              id="class-section"
              label="Section"
              placeholder="e.g. A (optional)"
              error={errors.section?.message}
              disabled={isSubmitting}
              {...register("section")}
            />
          </div>
          <div>
            <Input
              id="class-academic-year"
              label="Academic year"
              placeholder="e.g. 2026–27"
              error={errors.academicYear?.message}
              disabled={isSubmitting}
              {...register("academicYear")}
            />
          </div>
        </div>
      </section>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4">
        <svg className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3l-7.5-13.1a2 2 0 0 0-3.4 0Z" />
        </svg>
        <div>
          <p className="text-xs font-semibold text-amber-900">More curriculum detail is coming</p>
          <p className="mt-1 text-xs leading-5 text-amber-800">Medium of instruction, class subjects, textbook editions and chapter mapping need proper API and database support. We will add them as a connected curriculum workflow in the next phase.</p>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting} className="min-h-[46px] w-full sm:w-auto">
          Cancel
        </Button>
        <Button type="submit" variant="ai" isLoading={isSubmitting} className="min-h-[46px] w-full sm:min-w-40 sm:w-auto">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
};
