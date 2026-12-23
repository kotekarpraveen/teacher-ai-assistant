import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findLesson: vi.fn(),
  findClass: vi.fn(),
  getProfile: vi.fn(),
  createGeneration: vi.fn(),
  findGeneration: vi.fn(),
  updateLesson: vi.fn(),
  syncResource: vi.fn(),
  generateLesson: vi.fn(),
  buildContext: vi.fn(),
  executeTrackedGeneration: vi.fn(),
  persistTrackedGeneration: vi.fn(),
  buildGenerationOutputMetadata: vi.fn((input) => ({
    schemaVersion: 1,
    contentType: input.contentType,
    promptVersion: input.promptVersion,
    providerPromptVersion: input.providerPromptVersion,
    generationMode: input.generationMode ?? "CREATE",
    qualityScore: input.qualityScore,
    ...input.details,
  })),
}));

vi.mock("../repositories/lesson.repository", () => ({
  LessonRepository: {
    findByIdAndTeacherId: mocks.findLesson,
    update: mocks.updateLesson,
  },
}));

vi.mock("../repositories/class.repository", () => ({
  ClassRepository: { findByIdAndTeacherId: mocks.findClass },
}));

vi.mock("../repositories/generation-request.repository", () => ({
  GenerationRequestRepository: {
    create: mocks.createGeneration,
    findById: mocks.findGeneration,
  },
}));

vi.mock("../services/teacher.service", () => ({
  TeacherService: { getProfileByUserId: mocks.getProfile },
}));

vi.mock("../services/content-sync.service", () => ({
  ContentSyncService: { syncResource: mocks.syncResource },
}));

vi.mock("@teacher-ai/ai", () => ({
  getAIProvider: () => ({ generateLesson: mocks.generateLesson }),
  LessonContextBuilder: { buildContext: mocks.buildContext },
  LessonOutputValidator: {
    parseJson: vi.fn((value: string) => JSON.parse(value)),
    validateSchema: vi.fn(() => ({ success: true, data: lessonContent })),
    checkSafety: vi.fn(() => ({ isSafe: true })),
    checkEducationalQuality: vi.fn(() => ({ isAcceptable: true, score: 94 })),
  },
}));

vi.mock("./generation-execution.service", () => ({
  executeTrackedGeneration: mocks.executeTrackedGeneration,
  persistTrackedGeneration: mocks.persistTrackedGeneration,
  buildGenerationOutputMetadata: mocks.buildGenerationOutputMetadata,
}));

vi.mock("../utils/prisma", () => ({
  prisma: {},
}));

vi.mock("../registry/curriculum-registry", () => ({
  CurriculumRegistry: { getEntry: vi.fn(() => null) },
}));

vi.mock("./resource-provenance", () => ({
  resolveLessonProvenance: vi.fn(() => null),
}));

vi.mock("./visual-hydration.utils", () => ({
  hydrateVisualLesson: vi.fn(),
}));

vi.mock("./lesson-merge.utils", () => ({
  mergeLessonContent: vi.fn(),
}));

import { LessonService } from "./lesson.service";

const lessonContent = {
  title: "Regenerated lesson",
  overview: "A clear overview of the topic.",
  learningObjectives: ["Explain the topic"],
  prerequisites: [],
  introduction: "Begin with a question.",
  teacherExplanation: "Explain the concept step by step.",
  examples: ["Example one"],
  classroomActivity: {
    title: "Think and discuss",
    instructions: "Discuss the example in pairs.",
    durationMinutes: 10,
  },
  practice: ["Answer the practice question."],
  quickAssessment: ["Explain one key idea."],
  homework: "Review the lesson.",
  teacherScript: "Welcome to the lesson.",
};

const existingLesson = {
  id: "lesson-1",
  teacherId: "teacher-1",
  classId: "class-1",
  generationRequestId: "generation-old",
  title: "Original lesson",
  subject: "Science",
  topic: "Microorganisms",
  curriculumBoard: "CBSE",
  difficulty: "MEDIUM",
  durationMinutes: 40,
  status: "SAVED",
  content: { ...lessonContent, title: "Original lesson", teacherInstructions: "Use examples." },
  archivedAt: null,
};

const generatedResult = {
  rawOutput: JSON.stringify(lessonContent),
  parsedContent: lessonContent,
  provider: "MOCK",
  model: "mock-pedagogy-v1",
  promptVersion: "lesson/mock-prompt.v1",
  latencyMs: 25,
  inputTokens: 100,
  outputTokens: 200,
  estimatedCost: 0,
};

describe("LessonService.regenerateLesson", () => {
  const tx = { transaction: "lesson-regeneration-test" };

  beforeEach(() => {
    vi.clearAllMocks();

    mocks.findLesson.mockResolvedValue(existingLesson);
    mocks.findClass.mockResolvedValue({
      id: "class-1",
      grade: "8",
      curriculumBoard: "CBSE",
      name: "Class 8A",
    });
    mocks.getProfile.mockResolvedValue({
      subjects: ["Science"],
      preferredLanguage: "English",
    });
    mocks.createGeneration.mockResolvedValue({ id: "generation-new" });
    mocks.findGeneration.mockResolvedValue({
      id: "generation-new",
      status: "COMPLETED",
      provider: "MOCK",
      outputMetadata: { fallbackUsed: true },
      completedAt: new Date(),
    });
    mocks.generateLesson.mockResolvedValue(generatedResult);
    mocks.buildContext.mockReturnValue({ classId: "class-1", topic: "Microorganisms" });
    mocks.executeTrackedGeneration.mockImplementation(async (_id, options) => ({
      providerResult: await options.generate(),
      content: lessonContent,
      quality: { isAcceptable: true, score: 94 },
    }));
    mocks.updateLesson.mockResolvedValue({
      ...existingLesson,
      title: lessonContent.title,
      content: lessonContent,
      generationRequestId: "generation-new",
      status: "DRAFT",
    });
    mocks.syncResource.mockResolvedValue(undefined);
    mocks.persistTrackedGeneration.mockImplementation(
      async (_id, _result, metadata) => metadata.persistResource(tx),
    );
  });

  it("runs tracked validation and persists lesson plus content sync through the same transaction", async () => {
    const result = await LessonService.regenerateLesson(
      "teacher-1",
      "lesson-1",
      "Use a practical classroom demonstration.",
    );

    expect(mocks.createGeneration).toHaveBeenCalledWith(
      expect.objectContaining({
        teacherId: "teacher-1",
        contentType: "LESSON",
        resourceId: "lesson-1",
        promptVersion: "lesson/regenerate.v1",
        status: "PENDING",
      }),
    );
    expect(mocks.executeTrackedGeneration).toHaveBeenCalledWith(
      "generation-new",
      expect.objectContaining({
        generate: expect.any(Function),
        validateSchema: expect.any(Function),
        checkSafety: expect.any(Function),
        checkQuality: expect.any(Function),
      }),
    );
    expect(mocks.generateLesson).toHaveBeenCalledOnce();

    expect(mocks.persistTrackedGeneration).toHaveBeenCalledWith(
      "generation-new",
      generatedResult,
      expect.objectContaining({
        outputMetadata: {
          schemaVersion: 1,
          contentType: "LESSON",
          promptVersion: "lesson/regenerate.v1",
          providerPromptVersion: "lesson/mock-prompt.v1",
          generationMode: "REGENERATE",
          qualityScore: 94,
        },
        persistResource: expect.any(Function),
      }),
    );

    expect(mocks.updateLesson).toHaveBeenCalledWith(
      "lesson-1",
      expect.objectContaining({
        title: "Regenerated lesson",
        generationRequestId: "generation-new",
        status: "DRAFT",
      }),
      tx,
    );
    expect(mocks.syncResource).toHaveBeenCalledWith(
      expect.objectContaining({
        teacherId: "teacher-1",
        type: "LESSON",
        resourceId: "lesson-1",
        title: "Regenerated lesson",
      }),
      tx,
    );
    expect(result).toMatchObject({
      id: "lesson-1",
      generationRequestId: "generation-new",
      status: "DRAFT",
    });
  });

  it("does not persist or sync the lesson when tracked generation validation fails", async () => {
    mocks.executeTrackedGeneration.mockRejectedValue(
      Object.assign(new Error("Generated content failed safety validation"), {
        statusCode: 422,
      }),
    );

    await expect(
      LessonService.regenerateLesson("teacher-1", "lesson-1"),
    ).rejects.toMatchObject({ statusCode: 422 });

    expect(mocks.persistTrackedGeneration).not.toHaveBeenCalled();
    expect(mocks.updateLesson).not.toHaveBeenCalled();
    expect(mocks.syncResource).not.toHaveBeenCalled();
  });

  it("returns null without creating a generation request when the lesson is not owned by the teacher", async () => {
    mocks.findLesson.mockResolvedValue(null);

    await expect(
      LessonService.regenerateLesson("teacher-1", "lesson-other"),
    ).resolves.toBeNull();

    expect(mocks.createGeneration).not.toHaveBeenCalled();
    expect(mocks.generateLesson).not.toHaveBeenCalled();
  });
});
