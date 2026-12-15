import { describe, expect, it } from "vitest";
import {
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

  it("rejects unknown registry IDs instead of trusting client metadata", () => {
    expect(() => resolveResourceProvenance({
      curriculumTopicId: "CLIENT_SUPPLIED_VERIFIED_ID",
      targetClass: { grade: "1", curriculumBoard: "Karnataka State Board" },
      teacherProfile: { subjects: ["Mathematics"] },
      subject: "Mathematics",
      topic: "What is Long? What is Round?",
    })).toThrow("Unknown curriculum topic");
  });
});
