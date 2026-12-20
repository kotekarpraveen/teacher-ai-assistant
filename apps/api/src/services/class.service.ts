import type { CreateClassRequest, UpdateClassRequest } from "@teacher-ai/contracts";
import { ClassRepository } from "../repositories/class.repository";

const clean = (value?: string) => value?.trim() || null;

export class ClassService {
  static async getClasses(teacherId: string, includeArchived = false) {
    return ClassRepository.findManyByTeacherId(teacherId, includeArchived);
  }
  static async getClassById(teacherId: string, classId: string) {
    return ClassRepository.findByIdAndTeacherId(classId, teacherId);
  }
  static async createClass(teacherId: string, data: CreateClassRequest) {
    return ClassRepository.create({
      teacherId, name: data.name, grade: data.grade,
      section: clean(data.section), curriculumBoard: clean(data.curriculumBoard),
      academicYear: clean(data.academicYear), medium: clean(data.medium) || "English",
      subject: clean(data.subject), textbookName: clean(data.textbookName),
      textbookEdition: clean(data.textbookEdition),
    });
  }
  static async updateClass(teacherId: string, classId: string, data: UpdateClassRequest) {
    const existing = await this.getClassById(teacherId, classId);
    if (!existing) return null;
    return ClassRepository.update(classId, {
      name: data.name, grade: data.grade,
      section: data.section !== undefined ? clean(data.section) : undefined,
      curriculumBoard: data.curriculumBoard !== undefined ? clean(data.curriculumBoard) : undefined,
      academicYear: data.academicYear !== undefined ? clean(data.academicYear) : undefined,
      medium: data.medium !== undefined ? clean(data.medium) || "English" : undefined,
      subject: data.subject !== undefined ? clean(data.subject) : undefined,
      textbookName: data.textbookName !== undefined ? clean(data.textbookName) : undefined,
      textbookEdition: data.textbookEdition !== undefined ? clean(data.textbookEdition) : undefined,
    });
  }
  static async archiveClass(teacherId: string, classId: string) {
    const existing = await this.getClassById(teacherId, classId);
    if (!existing) return null;
    return ClassRepository.archive(classId);
  }
}
