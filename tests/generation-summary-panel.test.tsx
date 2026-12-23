// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { GenerationSummaryPanel } from "../apps/web/src/components/resources/GenerationSummaryPanel";

describe("GenerationSummaryPanel", () => {
  it("clearly labels AI-generated resources", () => {
    render(<GenerationSummaryPanel summary={{ status: "COMPLETED", source: "AI", completedAt: "2026-12-23T09:00:00.000Z" }} />);
    expect(screen.getByText("Generation completed")).toBeTruthy();
    expect(screen.getByText("AI-generated")).toBeTruthy();
  });

  it("warns teachers when sample fallback content was used", () => {
    render(<GenerationSummaryPanel summary={{ status: "COMPLETED", source: "SAMPLE_FALLBACK", completedAt: null }} />);
    expect(screen.getByText("Sample fallback")).toBeTruthy();
    expect(screen.getByText(/Review and adapt this content before sharing it with students/i)).toBeTruthy();
  });

  it("handles resources created before generation tracking", () => {
    render(<GenerationSummaryPanel summary={{ status: "UNKNOWN", source: "UNKNOWN", completedAt: null }} />);
    expect(screen.getByText("Generation details unavailable")).toBeTruthy();
  });
});
