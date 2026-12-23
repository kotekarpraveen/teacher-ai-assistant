import { describe, expect, it, vi } from "vitest";
import {
  GenerationPipelineError,
  runGenerationPipeline,
} from "../packages/ai/src/pipeline/generationPipeline";

type Result = { rawOutput: string; provider: string };
type Content = { title: string };

const validOptions = () => ({
  generate: vi.fn().mockResolvedValue({
    rawOutput: '{"title":"Plant life"}',
    provider: "MOCK",
  } satisfies Result),
  getRawOutput: (result: Result) => result.rawOutput,
  parseJson: (raw: string) => JSON.parse(raw) as unknown,
  validateSchema: (value: unknown) =>
    typeof value === "object" &&
    value !== null &&
    "title" in value &&
    typeof value.title === "string"
      ? { success: true as const, data: { title: value.title } }
      : { success: false as const, error: "title is required" },
  checkSafety: () => ({ isSafe: true }),
  checkQuality: () => ({ isAcceptable: true, score: 100 }),
});

describe("runGenerationPipeline", () => {
  it("runs provider output through parsing, schema, safety and quality gates", async () => {
    const options = validOptions();
    const result = await runGenerationPipeline<Result, Content>(options);

    expect(result.content).toEqual({ title: "Plant life" });
    expect(result.quality.score).toBe(100);
  });

  it("uses already parsed provider content when supplied", async () => {
    const options = {
      ...validOptions(),
      generate: vi.fn().mockResolvedValue({
        rawOutput: "not-json",
        parsedContent: { title: "Plant life" },
        provider: "MOCK",
      }),
      getParsedContent: (result: { parsedContent?: Content }) =>
        result.parsedContent,
    };

    const result = await runGenerationPipeline(options);
    expect(result.content).toEqual({ title: "Plant life" });
  });

  it("classifies provider failures", async () => {
    const options = {
      ...validOptions(),
      generate: vi.fn().mockRejectedValue(new Error("provider unavailable")),
    };

    await expect(runGenerationPipeline(options)).rejects.toMatchObject({
      name: "GenerationPipelineError",
      stage: "PROVIDER_ERROR",
      details: "provider unavailable",
    });
  });

  it("rejects malformed JSON without attempting repair", async () => {
    const options = {
      ...validOptions(),
      generate: vi.fn().mockResolvedValue({
        rawOutput: '{"title":',
        provider: "MOCK",
      }),
    };

    await expect(runGenerationPipeline(options)).rejects.toMatchObject({
      stage: "MALFORMED_JSON",
    });
  });

  it("runs resource-specific preprocessing before schema validation", async () => {
    const options = {
      ...validOptions(),
      transformParsedOutput: (value: unknown) => ({
        ...(value as Content),
        title: "Hydrated lesson",
      }),
    };

    const result = await runGenerationPipeline(options);
    expect(result.content).toEqual({ title: "Hydrated lesson" });
  });

  it("classifies resource-specific preprocessing failures as schema failures", async () => {
    const options = {
      ...validOptions(),
      transformParsedOutput: () => {
        throw new Error("Visual schema is invalid");
      },
    };

    await expect(runGenerationPipeline(options)).rejects.toMatchObject({
      stage: "SCHEMA_VALIDATION_FAILED",
      details: "Visual schema is invalid",
    });
  });

  it("rejects schema-invalid output", async () => {
    const options = {
      ...validOptions(),
      validateSchema: () => ({
        success: false,
        error: "title is required",
      }),
    };

    await expect(runGenerationPipeline(options)).rejects.toMatchObject({
      stage: "SCHEMA_VALIDATION_FAILED",
    });
  });

  it("rejects unsafe output", async () => {
    const options = {
      ...validOptions(),
      checkSafety: () => ({ isSafe: false, reason: "unsafe marker" }),
    };

    await expect(runGenerationPipeline(options)).rejects.toMatchObject({
      stage: "SAFETY_VIOLATION",
      details: "unsafe marker",
    });
  });

  it("rejects output that fails the optional workload gate", async () => {
    const options = {
      ...validOptions(),
      checkWorkload: () => ({
        isAcceptable: false,
        reason: "Too many tasks for the requested time",
      }),
    };

    await expect(runGenerationPipeline(options)).rejects.toMatchObject({
      stage: "WORKLOAD_CHECK_FAILED",
      details: "Too many tasks for the requested time",
    });
  });

  it("rejects output that fails educational quality checks", async () => {
    const options = {
      ...validOptions(),
      checkQuality: () => ({
        isAcceptable: false,
        score: 40,
        feedback: ["Missing learning objectives"],
      }),
    };

    await expect(runGenerationPipeline(options)).rejects.toMatchObject({
      stage: "QUALITY_CHECK_FAILED",
      details: "Missing learning objectives",
    });
  });

  it("exposes the typed pipeline error for API tracking", () => {
    const error = new GenerationPipelineError(
      "PROVIDER_ERROR",
      "Provider failed",
      "timeout",
    );
    expect(error).toBeInstanceOf(Error);
    expect(error.stage).toBe("PROVIDER_ERROR");
  });
});
