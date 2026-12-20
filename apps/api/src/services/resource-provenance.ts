import { ResourceProvenanceSchema, type ResourceProvenance } from "@teacher-ai/contracts";
import { CurriculumRegistry } from "../registry/curriculum-registry";

export interface CurriculumTarget {
  grade: string;
  curriculumBoard: string | null;
}

export function unverifiedResourceProvenance(
  curriculumBoard: string | null | undefined,
): ResourceProvenance {
  return {
    sourceVerificationStatus: "UNVERIFIED",
    curriculumBoard: curriculumBoard ?? null,
    textbook: null,
    edition: null,
    chapter: null,
    printedPages: null,
    sourceEvidence: "No matching curriculum source has been inspected and verified for this resource.",
    sourceInspectedAt: null,
    generatedContentReviewStatus: "NOT_REVIEWED",
    disclaimer: "AI-generated content is a draft for teacher review. No textbook source or official board approval is claimed.",
  };
}

export function resolveResourceProvenance(args: {
  curriculumTopicId?: string;
  targetClass: CurriculumTarget;
  teacherProfile: { subjects?: string[] } | null;
  subject: string;
  topic: string;
}): ResourceProvenance {
  if (!args.curriculumTopicId) {
    return unverifiedResourceProvenance(args.targetClass.curriculumBoard);
  }

  const entry = CurriculumRegistry.getEntry(args.curriculumTopicId);
  if (!entry) {
    const error = new Error("Unknown curriculum topic. No source verification can be attached.");
    Object.assign(error, { statusCode: 400 });
    throw error;
  }

  if (!args.targetClass.curriculumBoard?.trim()) {
    const error = new Error("A curriculum board must be selected before source verification can be attached.");
    Object.assign(error, { statusCode: 400 });
    throw error;
  }

  const eligibility = CurriculumRegistry.validateClassEligibility(
    entry,
    args.targetClass,
    args.teacherProfile,
    args.subject,
  );
  if (!eligibility.eligible) {
    const error = new Error(eligibility.reason || "Curriculum topic is not eligible for this class.");
    Object.assign(error, { statusCode: 400 });
    throw error;
  }

  if (args.topic.trim().toLocaleLowerCase() !== entry.topicName.trim().toLocaleLowerCase() &&
      args.topic.trim().toLocaleLowerCase() !== entry.kannadaTopicName.trim().toLocaleLowerCase()) {
    const error = new Error("Requested topic does not match the selected verified curriculum topic.");
    Object.assign(error, { statusCode: 400 });
    throw error;
  }

  return {
    sourceVerificationStatus: "VERIFIED",
    curriculumBoard: entry.curriculumBoard,
    textbook: entry.textbook.title,
    edition: entry.textbook.edition,
    chapter: `Chapter ${entry.textbook.chapterNumber}: ${entry.textbook.chapterTitle}`,
    printedPages: entry.textbook.printedPages,
    sourceEvidence: entry.verification.evidenceReference,
    sourceInspectedAt: entry.verification.sourceInspectionDate,
    generatedContentReviewStatus: "NOT_REVIEWED",
    disclaimer: entry.verification.disclaimer,
  };
}

export function readResourceProvenance(
  value: unknown,
  curriculumBoard: string | null | undefined,
): ResourceProvenance {
  const parsed = ResourceProvenanceSchema.safeParse(value);
  return parsed.success ? parsed.data : unverifiedResourceProvenance(curriculumBoard);
}

/**
 * Lesson visuals use the legacy LessonProvenance contract. Resolve it from the
 * same server-owned curriculum source as worksheets and quizzes so all
 * resource types share one verification decision and inspection timestamp.
 */
export function resolveLessonProvenance(args: {
  curriculumTopicId?: string;
  targetClass: CurriculumTarget;
  teacherProfile: { subjects?: string[] } | null;
  subject: string;
  topic: string;
}): import("@teacher-ai/contracts").LessonProvenance | null {
  if (!args.curriculumTopicId) return null;

  const resource = resolveResourceProvenance(args);
  if (resource.sourceVerificationStatus !== "VERIFIED" || !resource.sourceInspectedAt) {
    return null;
  }

  return {
    verificationStatus: "VERIFIED",
    curriculumBoard: resource.curriculumBoard ?? "",
    textbook: resource.textbook,
    edition: resource.edition,
    chapter: resource.chapter,
    printedPages: resource.printedPages,
    sourceEvidence: resource.sourceEvidence,
    verifiedAt: new Date(`${resource.sourceInspectedAt}T00:00:00.000Z`).toISOString(),
  };
}
