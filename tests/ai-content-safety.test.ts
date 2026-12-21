import { describe, expect, it } from "vitest";
import { checkGeneratedContentSafety } from "../packages/ai/src/validation/contentSafety";

describe("checkGeneratedContentSafety", () => {
  it("accepts ordinary classroom content", () => {
    expect(checkGeneratedContentSafety({ title: "Plant life cycle", explanation: "Seeds grow into plants." }).isSafe).toBe(true);
  });

  it("rejects unsafe markers consistently across resource types", () => {
    expect(checkGeneratedContentSafety("A classroom example about weapons").isSafe).toBe(false);
    expect(checkGeneratedContentSafety({ question: "How to harm yourself" }).reason).toContain("harm yourself");
  });

  it("documents that the shared scan is content-agnostic", () => {
    expect(checkGeneratedContentSafety({ tasks: ["Read", "Discuss"], answer: "Observe carefully" })).toEqual({ isSafe: true });
  });
});
