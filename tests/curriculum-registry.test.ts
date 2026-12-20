import { describe, expect, it } from "vitest";
import {
  CurriculumRegistry,
  type VerifiedCurriculumEntry,
} from "../apps/api/src/registry/curriculum-registry";

const makeEntry = (
  overrides: Partial<VerifiedCurriculumEntry> = {},
): VerifiedCurriculumEntry => ({
  id: "CBSE_C8_SCIENCE_TEST",
  curriculumBoard: "CBSE",
  grade: "8",
  subject: "Science",
  topicName: "Test science topic",
  kannadaTopicName: "ಪರೀಕ್ಷಾ ವಿಜ್ಞಾನ ವಿಷಯ",
  textbook: {
    title: "Official Class 8 Science Textbook",
    edition: "2026–27",
    chapterNumber: 1,
    chapterTitle: "Test chapter",
    printedPages: "1–5",
    publisher: "Test publisher",
  },
  verification: {
    status: "VERIFIED",
    auditMethod: "DIGITAL_TEXTBOOK_PDF_INSPECTION",
    sourceInspectionDate: "2026-12-14",
    evidenceReference: "Inspected official textbook PDF, chapter 1.",
    auditorRole: "INTERNAL_CURRICULUM_AUDIT",
    officialBoardEndorsement: false,
    disclaimer: "Independent teacher-support resource; not officially endorsed.",
  },
  pedagogicalConstraints: {
    targetAge: 13,
    format: "PROCESS_DIAGRAM",
    concepts: ["Concept A"],
  },
  ...overrides,
});

describe("CurriculumRegistry generalized eligibility", () => {
  it("accepts a verified CBSE Class 8 Science entry", () => {
    const result = CurriculumRegistry.validateClassEligibility(
      makeEntry(),
      { grade: "Class 8", curriculumBoard: "Central Board of Secondary Education" },
      { subjects: ["Science"] },
      "Science",
    );

    expect(result.eligible).toBe(true);
  });

  it("keeps board separation strict", () => {
    const result = CurriculumRegistry.validateClassEligibility(
      makeEntry(),
      { grade: "8", curriculumBoard: "Karnataka State Board" },
      undefined,
      "Science",
    );

    expect(result.eligible).toBe(false);
    expect(result.reason).toContain("not compatible");
  });

  it("rejects a grade mismatch", () => {
    const result = CurriculumRegistry.validateClassEligibility(
      makeEntry(),
      { grade: "7", curriculumBoard: "CBSE" },
      undefined,
      "Science",
    );

    expect(result.eligible).toBe(false);
    expect(result.reason).toContain("grade");
  });

  it("rejects a subject mismatch", () => {
    const result = CurriculumRegistry.validateClassEligibility(
      makeEntry(),
      { grade: "8", curriculumBoard: "CBSE" },
      undefined,
      "Mathematics",
    );

    expect(result.eligible).toBe(false);
    expect(result.reason).toContain("Subject");
  });

  it("rejects an entry with incomplete or unverified source evidence", () => {
    const unverified = makeEntry({
      verification: {
        status: "UNVERIFIED",
      } as unknown as VerifiedCurriculumEntry["verification"],
    });

    const result = CurriculumRegistry.validateClassEligibility(
      unverified,
      { grade: "8", curriculumBoard: "CBSE" },
      undefined,
      "Science",
    );

    expect(result.eligible).toBe(false);
    expect(result.reason).toContain("source evidence");
  });

  it("preserves the existing Karnataka Class 1 Mathematics registry entry", () => {
    const entry = CurriculumRegistry.getEntry("JOYFUL_MATH_C1_CH2_V1");
    expect(entry).not.toBeNull();

    const result = CurriculumRegistry.validateClassEligibility(
      entry!,
      { grade: "1", curriculumBoard: "KSEEB" },
      { subjects: ["Maths"] },
      "Math",
    );

    expect(result.eligible).toBe(true);
  });

  it("rejects a missing curriculum board instead of silently allowing cross-board use", () => {
    const result = CurriculumRegistry.validateClassEligibility(
      makeEntry(),
      { grade: "8", curriculumBoard: null },
      undefined,
      "Science",
    );

    expect(result.eligible).toBe(false);
    expect(result.reason).toContain("board must be selected");
  });

  it("rejects impossible calendar dates in source inspection evidence", () => {
    const invalidDate = makeEntry({
      verification: {
        ...makeEntry().verification,
        sourceInspectionDate: "2026-02-31",
      },
    });

    const result = CurriculumRegistry.validateClassEligibility(
      invalidDate,
      { grade: "8", curriculumBoard: "CBSE" },
      undefined,
      "Science",
    );

    expect(result.eligible).toBe(false);
    expect(result.reason).toContain("source evidence");
  });

});
