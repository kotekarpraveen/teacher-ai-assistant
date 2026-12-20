import { describe, expect, it } from "vitest";
import { parseModelJson } from "../packages/ai/src/validation/parseModelJson";

describe("parseModelJson", () => {
  it("parses plain JSON", () => {
    expect(parseModelJson('{"title":"Matter"}')).toEqual({ title: "Matter" });
  });

  it("parses JSON inside a markdown code fence", () => {
    expect(parseModelJson('```json\n{"title":"Matter"}\n```')).toEqual({
      title: "Matter",
    });
  });

  it("parses a generic markdown code fence", () => {
    expect(parseModelJson('```\n{"count":3}\n```')).toEqual({ count: 3 });
  });

  it("rejects empty or malformed output without attempting repair", () => {
    expect(() => parseModelJson("   ")).toThrow("AI output is empty");
    expect(() => parseModelJson('{"title":')).toThrow();
    expect(() => parseModelJson('Here is the JSON: {"title":"Matter"}')).toThrow();
  });
});
