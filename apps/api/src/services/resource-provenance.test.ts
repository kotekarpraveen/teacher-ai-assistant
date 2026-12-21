import { describe, expect, it } from "vitest";
import {
  resolveLessonProvenance,
  resolveResourceProvenance,
  unverifiedResourceProvenance,
} from "./resource-provenance";

describe("resource provenance", () => {
  it("does not claim verification when no registry topic is selected", () => {
    const provenance = unverifiedResourceProvenance("CBSE");
    expect(provenance.sourceVerificationStatus).toBe("UNVERIFIED");
    expect(provenance.generatedContentReviewStatus).toBe("NOT_REVIEWED");
    expect(provenance.textbook).toBeNull();
  });

  it("attaches source evidence only for an eligible exact registry topic", () => {
    const provenance = resolveResourceProvenance({
      curriculumTopicId: "JOYFUL_MATH_C1_CH2_V1",
      targetClass: { grade: "1", curriculumBoard: "Karnataka State Board" },
      teacherProfile: { subjects: ["Mathematics"] },
      subject: "Mathematics",
      topic: "What is Long? What is Round?",
    });

    expect(provenance.sourceVerificationStatus).toBe("VERIFIED");
    expect(provenance.sourceInspectedAt).toBe("2026-11-04");
    expect(provenance.generatedContentReviewStatus).toBe("NOT_REVIEWED");
    expect(provenance.disclaimer).toContain("not officially");
  });

  it("rejects board, class, subject, or topic mismatches", () => {
    expect(() => resolveResourceProvenance({
      curriculumTopicId: "JOYFUL_MATH_C1_CH2_V1",
      targetClass: { grade: "1", curriculumBoard: "CBSE" },
      teacherProfile: { subjects: ["Mathematics"] },
      subject: "Mathematics",
      topic: "What is Long? What is Round?",
    })).toThrow();

    expect(() => resolveResourceProvenance({
      curriculumTopicId: "JOYFUL_MATH_C1_CH2_V1",
      targetClass: { grade: "1", curriculumBoard: "Karnataka State Board" },
      teacherProfile: { subjects: ["Mathematics"] },
      subject: "Mathematics",
      topic: "Fractions",
    })).toThrow();
  });

  it("rejects class-grade and teacher-subject mismatches before marking a source verified", () => {
    expect(() => resolveResourceProvenance({
      curriculumTopicId: "JOYFUL_MATH_C1_CH2_V1",
      targetClass: { grade: "2", curriculumBoard: "Karnataka State Board" },
      teacherProfile: { subjects: ["Mathematics"] },
      subject: "Mathematics",
      topic: "What is Long? What is Round?",
    })).toThrow();

    expect(() => resolveResourceProvenance({
      curriculumTopicId: "JOYFUL_MATH_C1_CH2_V1",
      targetClass: { grade: "1", curriculumBoard: "Karnataka State Board" },
      teacherProfile: { subjects: ["Science"] },
      subject: "Mathematics",
      topic: "What is Long? What is Round?",
    })).toThrow();
  });

  it("requires a selected curriculum board for verified provenance", () => {
    expect(() => resolveResourceProvenance({
      curriculumTopicId: "JOYFUL_MATH_C1_CH2_V1",
      targetClass: { grade: "1", curriculumBoard: null },
      teacherProfile: { subjects: ["Mathematics"] },
      subject: "Mathematics",
      topic: "What is Long? What is Round?",
    })).toThrow("A curriculum board must be selected");
  });

  it("rejects unknown registry IDs instead of trusting client metadata", () => {
    expect(() => resolveResourceProvenance({
      curriculumTopicId: "CLIENT_SUPPLIED_VERIFIED_ID",
      targetClass: { grade: "1", curriculumBoard: "Karnataka State Board" },
      teacherProfile: { subjects: ["Mathematics"] },
      subject: "Mathematics",
      topic: "What is Long? What is Round?",
    })).toThrow("Unknown curriculum topic");
  });

  it("uses the source inspection date for lesson provenance, not generation time", () => {
    const provenance = resolveLessonProvenance({
      curriculumTopicId: "JOYFUL_MATH_C1_CH2_V1",
      targetClass: { grade: "1", curriculumBoard: "Karnataka State Board" },
      teacherProfile: { subjects: ["Mathematics"] },
      subject: "Mathematics",
      topic: "What is Long? What is Round?",
    });

    expect(provenance?.verificationStatus).toBe("VERIFIED");
    expect(provenance?.verifiedAt).toBe("2026-11-04T00:00:00.000Z");
    expect(provenance?.sourceEvidence).toContain("uploaded digital textbook PDF");
  });

  it("returns no verified lesson provenance when no curriculum topic is selected", () => {
    const provenance = resolveLessonProvenance({
      targetClass: { grade: "8", curriculumBoard: "CBSE" },
      teacherProfile: null,
      subject: "Science",
      topic: "Matter",
    });

    expect(provenance).toBeNull();
  });

});
