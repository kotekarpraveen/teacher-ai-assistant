import { z } from "zod";

export const CreateClassSchema = z.object({
  name: z.string().trim().min(1, "Class name is required").max(100),
  grade: z.string().trim().min(1, "Grade is required").max(50),
  section: z.string().trim().max(50).optional().or(z.literal("")),
  curriculumBoard: z.string().trim().max(80).optional().or(z.literal("")),
  academicYear: z.string().trim().max(50).optional().or(z.literal("")),
  medium: z.string().trim().max(50).optional().or(z.literal("")),
  subject: z.string().trim().max(100).optional().or(z.literal("")),
  textbookName: z.string().trim().max(200).optional().or(z.literal("")),
  textbookEdition: z.string().trim().max(100).optional().or(z.literal("")),
});

export const UpdateClassSchema = CreateClassSchema.partial();
export type CreateClassRequest = z.input<typeof CreateClassSchema>;
export type UpdateClassRequest = z.input<typeof UpdateClassSchema>;

export interface ClassDTO {
  id: string;
  teacherId: string;
  name: string;
  grade: string;
  section: string | null;
  curriculumBoard: string | null;
  academicYear: string | null;
  medium: string;
  subject: string | null;
  textbookName: string | null;
  textbookEdition: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
  archivedAt: string | Date | null;
}
export interface ClassResponse { class: ClassDTO }
export interface ClassListResponse { classes: ClassDTO[] }
