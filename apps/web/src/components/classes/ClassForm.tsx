import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CreateClassSchema, type CreateClassRequest } from "@teacher-ai/contracts";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";

interface ClassFormProps {
  initialValues?: Partial<CreateClassRequest>;
  onSubmit: (data: CreateClassRequest) => Promise<void>;
  onCancel: () => void;
  submitLabel?: string;
  isSubmitting?: boolean;
}

const fieldClass = "min-h-[48px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";

const FieldLabel: React.FC<{ htmlFor: string; children: React.ReactNode; hint?: string }> = ({htmlFor,children,hint}) => (
  <div className="mb-2"><label htmlFor={htmlFor} className="block text-xs font-semibold text-slate-700">{children}</label>{hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}</div>
);

export const ClassForm: React.FC<ClassFormProps> = ({ initialValues, onSubmit, onCancel, submitLabel = "Save class", isSubmitting = false }) => {
  const { register, handleSubmit, formState: { errors } } = useForm<CreateClassRequest>({
    resolver: zodResolver(CreateClassSchema),
    defaultValues: {
      name: initialValues?.name || "", grade: initialValues?.grade || "",
      section: initialValues?.section || "", curriculumBoard: initialValues?.curriculumBoard || "",
      academicYear: initialValues?.academicYear || "", medium: initialValues?.medium || "English",
      subject: initialValues?.subject || "", textbookName: initialValues?.textbookName || "",
      textbookEdition: initialValues?.textbookEdition || "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <section aria-labelledby="class-identity-heading">
        <div className="mb-4 flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-xs font-bold text-violet-700">01</span><div><h2 id="class-identity-heading" className="text-sm font-semibold text-slate-900">Class details</h2><p className="mt-1 text-xs leading-5 text-slate-500">Give your classroom a recognisable identity.</p></div></div>
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:grid-cols-2 sm:p-5">
          <div className="sm:col-span-2"><Input id="class-name" label="Class name *" placeholder="e.g. Class 7 · Mathematics · Section A" error={errors.name?.message} disabled={isSubmitting} {...register("name")}/></div>
          <div><Input id="class-grade" label="Grade / Standard *" placeholder="e.g. Class 7" error={errors.grade?.message} disabled={isSubmitting} {...register("grade")}/></div>
          <div><Input id="class-section" label="Section" placeholder="e.g. A" disabled={isSubmitting} {...register("section")}/></div>
          <div><Input id="class-academic-year" label="Academic year" placeholder="e.g. 2026–27" disabled={isSubmitting} {...register("academicYear")}/></div>
        </div>
      </section>

      <section aria-labelledby="curriculum-context-heading">
        <div className="mb-4 flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-xs font-bold text-sky-700">02</span><div><h2 id="curriculum-context-heading" className="text-sm font-semibold text-slate-900">Curriculum & teaching context</h2><p className="mt-1 text-xs leading-5 text-slate-500">These details will be reused when creating resources for this class.</p></div></div>
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 sm:p-5">
          <div><FieldLabel htmlFor="class-board">Curriculum board</FieldLabel><select id="class-board" className={fieldClass} disabled={isSubmitting} {...register("curriculumBoard")}><option value="">Select board</option><option value="CBSE">CBSE</option><option value="Karnataka State Board">Karnataka State Board</option><option value="Maharashtra State Board">Maharashtra State Board</option><option value="ICSE">ICSE</option><option value="Other">Other</option></select></div>
          <div><FieldLabel htmlFor="class-medium">Medium of instruction</FieldLabel><select id="class-medium" className={fieldClass} disabled={isSubmitting} {...register("medium")}><option>English</option><option>Kannada</option><option>Hindi</option><option>Marathi</option><option>Urdu</option><option>Other</option></select></div>
          <div className="sm:col-span-2"><Input id="class-subject" label="Primary subject" placeholder="e.g. Mathematics, Science, English" disabled={isSubmitting} {...register("subject")}/></div>
        </div>
      </section>

      <section aria-labelledby="textbook-context-heading">
        <div className="mb-4 flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-xs font-bold text-amber-700">03</span><div><h2 id="textbook-context-heading" className="text-sm font-semibold text-slate-900">Textbook reference <span className="font-normal text-slate-400">(optional)</span></h2><p className="mt-1 text-xs leading-5 text-slate-500">Record the book used by your school. Chapter selection happens when you create a resource.</p></div></div>
        <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:grid-cols-2 sm:p-5">
          <div className="sm:col-span-2"><Input id="class-textbook" label="Textbook name" placeholder="e.g. NCERT Mathematics" disabled={isSubmitting} {...register("textbookName")}/></div>
          <div className="sm:col-span-2"><Input id="class-textbook-edition" label="Edition / academic year" placeholder="e.g. 2026–27 edition" disabled={isSubmitting} {...register("textbookEdition")}/></div>
        </div>
        <p className="mt-3 rounded-xl border border-violet-100 bg-violet-50/60 px-4 py-3 text-xs leading-5 text-violet-800">Curriculum entries will be labelled as verified only when their source and edition have been checked. Teacher-entered textbook details are saved as your class reference, not treated as official verification.</p>
      </section>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting} className="min-h-[46px] w-full sm:w-auto">Cancel</Button>
        <Button type="submit" variant="ai" isLoading={isSubmitting} className="min-h-[46px] w-full sm:min-w-40 sm:w-auto">{submitLabel}</Button>
      </div>
    </form>
  );
};
