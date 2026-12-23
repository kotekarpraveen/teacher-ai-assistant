import { describe, expect, it } from "vitest";
import { toGenerationSummary } from "./generation-summary";

describe("toGenerationSummary", () => {
  it("identifies normal AI generation without exposing provider details", () => {
    expect(toGenerationSummary({ status: "COMPLETED", outputMetadata: { fallbackUsed: false }, completedAt: new Date("2026-12-23T09:00:00.000Z") })).toEqual({ status: "COMPLETED", source: "AI", completedAt: "2026-12-23T09:00:00.000Z" });
  });

  it("identifies sample fallback generation", () => {
    expect(toGenerationSummary({ status: "COMPLETED", outputMetadata: { fallbackUsed: true }, completedAt: null })).toEqual({ status: "COMPLETED", source: "SAMPLE_FALLBACK", completedAt: null });
  });

  it("labels mock-provider output as sample fallback", () => {
    expect(toGenerationSummary({ status: "COMPLETED", provider: "MOCK", outputMetadata: { fallbackUsed: false } }).source).toBe("SAMPLE_FALLBACK");
  });

  it("preserves pending and failed lifecycle states", () => {
    expect(toGenerationSummary({ status: "PENDING" }).status).toBe("PENDING");
    expect(toGenerationSummary({ status: "FAILED" }).status).toBe("FAILED");
  });

  it("returns an explicit unknown state for legacy or missing records", () => {
    expect(toGenerationSummary(null)).toEqual({ status: "UNKNOWN", source: "UNKNOWN", completedAt: null });
  });
});
