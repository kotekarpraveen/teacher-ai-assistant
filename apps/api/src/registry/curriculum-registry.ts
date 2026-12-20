import { deepFreeze } from "../utils/deep-freeze";
import { CANONICAL_OBJECT_IDS, type CanonicalObjectId, type VisualFormatType } from "@teacher-ai/contracts";

export interface TextbookCitation {
  title: string;
  edition: string;
  chapterNumber: number;
  chapterTitle: string;
  printedPages: string;
  publisher: string;
}

export interface VerificationEvidence {
  status: "VERIFIED";
  auditMethod: "DIGITAL_TEXTBOOK_PDF_INSPECTION";
  sourceInspectionDate: string;
  evidenceReference: string;
  auditorRole: "INTERNAL_CURRICULUM_AUDIT";
  officialBoardEndorsement: false;
  disclaimer: string;
}

export interface VerifiedCurriculumEntry {
  id: string;
  curriculumBoard: string;
  grade: string;
  subject: string;
  topicName: string;
  kannadaTopicName: string;
  textbook: TextbookCitation;
  verification: VerificationEvidence;
  pedagogicalConstraints: {
    targetAge: number;
    format: VisualFormatType;
    concepts: readonly string[];
    canonicalObjects?: readonly CanonicalObjectId[];
  };
}

export const VERIFIED_CURRICULUM_REGISTRY: Record<string, Readonly<VerifiedCurriculumEntry>> = deepFreeze({
  JOYFUL_MATH_C1_CH2_V1: {
    id: "JOYFUL_MATH_C1_CH2_V1",
    curriculumBoard: "Karnataka State Board",
    grade: "1",
    subject: "Mathematics",
    topicName: "What is Long? What is Round?",
    kannadaTopicName: "ಯಾವುದು ಉದ್ದ? ಯಾವುದು ದುಂಡು?",
    textbook: {
      title: "Joyful Mathematics, Class 1, Part 1, English and Kannada Bilingual",
      edition: "Revised 2026–27",
      chapterNumber: 2,
      chapterTitle: "What is Long? What is Round?",
      printedPages: "13–14",
      publisher: "Karnataka Textbook Society (KTBS), Bengaluru",
    },
    verification: {
      status: "VERIFIED",
      auditMethod: "DIGITAL_TEXTBOOK_PDF_INSPECTION",
      sourceInspectionDate: "2026-11-04",
      evidenceReference:
        "Inspection of uploaded digital textbook PDF: Joyful Mathematics, Class 1, Part 1, English and Kannada Bilingual (Revised 2026–27), Chapter 2, printed pages 13–14, Section: Shapes (ಆಕಾರಗಳು).",
      auditorRole: "INTERNAL_CURRICULUM_AUDIT",
      officialBoardEndorsement: false,
      disclaimer:
        "Independent teacher-support resource aligned to the Karnataka State Board syllabus; not officially published, endorsed, or approved by KTBS, DSERT, or the Government of Karnataka.",
    },
    pedagogicalConstraints: {
      targetAge: 6,
      format: "SORTING_DIAGRAM",
      concepts: ["Long vs Round", "Rolling vs Sliding", "Multi-perspective viewing"],
      canonicalObjects: CANONICAL_OBJECT_IDS,
    },
  },
});

const normalize = (value: string): string =>
  value.trim().toLowerCase().replace(/\s+/g, " ");

const normalizeGrade = (grade: string): string =>
  normalize(grade).replace(/^(grade|class)\s*/, "");

const normalizeSubject = (subject: string): string => {
  const value = normalize(subject);
  if (["math", "maths", "mathematics"].includes(value)) return "mathematics";
  if (["science", "general science"].includes(value)) return "science";
  return value;
};

const normalizeBoard = (board: string): string => {
  const value = normalize(board);
  if (["karnataka", "karnataka board", "karnataka state board", "kseeb", "ktbs"].includes(value)) {
    return "karnataka state board";
  }
  if (["central board of secondary education", "cbse"].includes(value)) return "cbse";
  return value;
};

export class CurriculumRegistry {
  static getEntry(topicId: string): VerifiedCurriculumEntry | null {
    return (VERIFIED_CURRICULUM_REGISTRY[topicId] as VerifiedCurriculumEntry) ?? null;
  }

  static getAllEntries(): VerifiedCurriculumEntry[] {
    return Object.values(VERIFIED_CURRICULUM_REGISTRY) as VerifiedCurriculumEntry[];
  }

  static validateClassEligibility(
    entry: VerifiedCurriculumEntry,
    targetClass: { grade: string; curriculumBoard?: string | null },
    teacherProfile?: { subjects?: string[] } | null,
    requestedSubject?: string,
  ): { eligible: boolean; reason?: string } {
    const evidence = entry.verification as VerificationEvidence | undefined;
    const validInspectionDate =
      typeof evidence?.sourceInspectionDate === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(evidence.sourceInspectionDate) &&
      !Number.isNaN(Date.parse(evidence.sourceInspectionDate)) &&
      new Date(evidence.sourceInspectionDate).toISOString().slice(0, 10) === evidence.sourceInspectionDate;

    if (
      evidence?.status !== "VERIFIED" ||
      evidence.auditMethod !== "DIGITAL_TEXTBOOK_PDF_INSPECTION" ||
      !validInspectionDate ||
      !evidence.evidenceReference?.trim() ||
      !evidence.disclaimer?.trim() ||
      evidence.officialBoardEndorsement !== false
    ) {
      return {
        eligible: false,
        reason: "Curriculum source evidence is missing, incomplete, or not verified.",
      };
    }

    if (!requestedSubject || requestedSubject.trim() === "") {
      return { eligible: false, reason: "Subject is required for curriculum topic generation." };
    }

    if (normalizeSubject(requestedSubject) !== normalizeSubject(entry.subject)) {
      return {
        eligible: false,
        reason: `Subject '${requestedSubject}' does not match verified topic subject '${entry.subject}'.`,
      };
    }

    if (teacherProfile?.subjects && teacherProfile.subjects.length > 0) {
      const teacherHasSubject = teacherProfile.subjects.some(
        (subject) => normalizeSubject(subject) === normalizeSubject(entry.subject),
      );
      if (!teacherHasSubject) {
        return {
          eligible: false,
          reason: `Educator profile subjects (${teacherProfile.subjects.join(", ")}) do not list '${entry.subject}'.`,
        };
      }
    }

    if (normalizeGrade(targetClass.grade) !== normalizeGrade(entry.grade)) {
      return {
        eligible: false,
        reason: `Target class grade '${targetClass.grade}' does not match verified topic grade 'Class ${entry.grade}'.`,
      };
    }

    if (!targetClass.curriculumBoard?.trim()) {
      return {
        eligible: false,
        reason: "A curriculum board must be selected before using a verified curriculum topic.",
      };
    }

    if (normalizeBoard(targetClass.curriculumBoard) !== normalizeBoard(entry.curriculumBoard)) {
      return {
        eligible: false,
        reason: `Class curriculum board '${targetClass.curriculumBoard}' is not compatible with verified topic board '${entry.curriculumBoard}'.`,
      };
    }

    return { eligible: true };
  }
}
