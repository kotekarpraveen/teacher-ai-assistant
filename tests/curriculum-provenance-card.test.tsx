// @vitest-environment jsdom
import React from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { CurriculumProvenanceCard } from "../apps/web/src/components/visual/CurriculumProvenanceCard";
import type { LessonProvenance } from "@teacher-ai/contracts";

const verifiedProvenance: LessonProvenance = {
  verificationStatus: "VERIFIED",
  curriculumBoard: "CBSE",
  textbook: "Curiosity — Textbook of Science for Grade 8",
  edition: "Reprint 2026–27",
  chapter: "Chapter 1: Exploring the Investigative World of Science",
  printedPages: "1–8",
  sourceEvidence: "Official NCERT chapter PDF inspected; chapter heading and printed page range recorded.",
  verifiedAt: "2026-12-14T00:00:00.000Z",
};

describe("CurriculumProvenanceCard", () => {
  it("renders the resource's actual provenance instead of hard-coded board or textbook details", () => {
    render(<CurriculumProvenanceCard provenance={verifiedProvenance} />);

    expect(screen.getByText("CBSE")).toBeTruthy();
    expect(screen.getByText("Curiosity — Textbook of Science for Grade 8")).toBeTruthy();
    expect(screen.getByText("Reprint 2026–27")).toBeTruthy();
    expect(screen.getByText(/Chapter 1:/)).toBeTruthy();
    expect(screen.getByText(/Printed pages:\s*1–8/)).toBeTruthy();
    expect(screen.queryByText(/Karnataka State Board — Class 1 Mathematics/)).toBeNull();
    expect(screen.queryByText(/Joyful Mathematics/)).toBeNull();
  });

  it("labels only source verification and explains that it is not official endorsement", () => {
    render(<CurriculumProvenanceCard provenance={verifiedProvenance} />);

    expect(screen.getAllByTestId("provenance-verified-badge")[0].textContent).toContain("Source verified");
    const disclaimer = screen.getAllByTestId("provenance-disclaimer-notice")[0];
    expect(disclaimer.textContent).toContain("not mean this resource is officially published");
    expect(disclaimer.textContent).toContain("review generated material");
  });

  it("shows missing metadata explicitly and never invents textbook defaults", () => {
    render(
      <CurriculumProvenanceCard
        provenance={{
          verificationStatus: "UNVERIFIED",
          curriculumBoard: "Karnataka State Board",
          textbook: null,
          edition: null,
          chapter: null,
          printedPages: null,
          sourceEvidence: "",
          verifiedAt: null,
        }}
      />,
    );

    expect(screen.getByTestId("provenance-unverified-badge").textContent).toContain("Source not verified");
    expect(screen.getAllByText("Not recorded").length).toBeGreaterThan(0);
    expect(screen.getByText("Edition not recorded")).toBeTruthy();
    expect(screen.getByText("Chapter not recorded")).toBeTruthy();
    expect(screen.getByText("Printed pages: Not recorded")).toBeTruthy();
    expect(screen.queryByText(/Joyful Mathematics/)).toBeNull();
    expect(screen.queryByText(/Revised 2026–27 Edition/)).toBeNull();
  });
});
