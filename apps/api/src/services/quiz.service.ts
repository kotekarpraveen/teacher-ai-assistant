import type {
  GenerateQuizRequest,
  UpdateQuizRequest,
  QuizDTO,
} from "@teacher-ai/contracts";
import {
  getAIProvider,
  QuizContextBuilder,
  QuizOutputValidator,
} from "@teacher-ai/ai";
import { ClassRepository } from "../repositories/class.repository";
import { QuizRepository } from "../repositories/quiz.repository";
import { GenerationRequestRepository } from "../repositories/generation-request.repository";
import { ContentSyncService } from "./content-sync.service";
import { TeacherService } from "./teacher.service";
import { Prisma } from "@prisma/client";
import { prisma } from "../utils/prisma";
import { toGenerationSummary } from "./generation-summary";
import { readResourceProvenance, resolveResourceProvenance } from "./resource-provenance";
import {
  buildGenerationOutputMetadata,
  executeTrackedGeneration,
  persistTrackedGeneration,
} from "./generation-execution.service";

export interface ServiceError extends Error {
  statusCode?: number;
}


export class QuizService {
  static async getQuizzes(teacherId: string, includeArchived = false) {
    return QuizRepository.findManyByTeacherId(teacherId, includeArchived);
  }

  static async getQuizById(teacherId: string, quizId: string) {
    return QuizRepository.findByIdAndTeacherId(quizId, teacherId);
  }

  static async generateQuiz(
    teacherId: string,
    data: GenerateQuizRequest,
  ) {
    const targetClass = await ClassRepository.findByIdAndTeacherId(
      data.classId,
      teacherId,
    );
    if (!targetClass) {
      const error: ServiceError = new Error("Class not found or unauthorized");
      error.statusCode = 404;
      throw error;
    }

    const profile = await TeacherService.getProfileByUserId(teacherId);

    const provenance = resolveResourceProvenance({
      curriculumTopicId: data.curriculumTopicId,
      targetClass: { grade: targetClass.grade, curriculumBoard: targetClass.curriculumBoard },
      teacherProfile: profile,
      subject: data.subject,
      topic: data.topic,
    });

    const context = QuizContextBuilder.buildContext(
      data,
      {
        id: targetClass.id,
        grade: targetClass.grade,
        section: targetClass.section,
        curriculumBoard: targetClass.curriculumBoard,
        name: targetClass.name,
      },
      profile,
    );

    const provider = getAIProvider();
    const promptVersion = "quiz/generate.v1";

    const providerType = process.env.AI_PROVIDER || "MOCK";
    const modelName = process.env.OPENAI_MODEL || (providerType === "OPENAI" ? "gpt-4o-mini" : "mock-pedagogy-v1");

    const genRequest = await GenerationRequestRepository.create({
      teacherId,
      contentType: "QUIZ",
      provider: providerType,
      model: modelName,
      promptVersion,
      status: "PENDING",
      inputContext: context as unknown as Prisma.InputJsonValue,
    });

    const { providerResult: result, content: validContent, quality: qualityRes } =
      await executeTrackedGeneration(genRequest.id, {
        generate: () => provider.generateQuiz(context),
        getRawOutput: (generationResult) => generationResult.rawOutput,
        getParsedContent: (generationResult) => generationResult.parsedContent,
        parseJson: QuizOutputValidator.parseJson,
        validateSchema: QuizOutputValidator.validateSchema,
        checkSafety: QuizOutputValidator.checkSafety,
        checkQuality: (content) =>
          QuizOutputValidator.checkEducationalQuality(content, context),
      });

    // Critical Requirement: Server-authoritative calculation of totalMarks
    const authoritativeTotalMarks =
      QuizOutputValidator.calculateTotalMarks(validContent);

    const quiz = await persistTrackedGeneration(genRequest.id, result, {
      outputMetadata: buildGenerationOutputMetadata({
        contentType: "QUIZ",
        promptVersion,
        providerPromptVersion: result.promptVersion,
        retryCount: result.retryCount ?? 0,
        fallbackUsed: result.fallbackUsed ?? result.provider === "MOCK_FALLBACK",
        qualityScore: qualityRes.score,
        details: {
          questionCount: validContent.questions.length,
          totalMarks: authoritativeTotalMarks,
        },
      }),
      getMetrics: (generationResult) => ({
        latencyMs: generationResult.latencyMs,
        inputTokens: generationResult.inputTokens,
        outputTokens: generationResult.outputTokens,
        estimatedCost: generationResult.estimatedCost,
      }),
      persistResource: async (tx) => {
        const created = await QuizRepository.create(
          {
            teacherId,
            classId: targetClass.id,
            generationRequestId: genRequest.id,
            title: validContent.title,
            subject: validContent.subject,
            topic: validContent.topic,
            curriculumBoard: targetClass.curriculumBoard,
            provenance: provenance as unknown as Prisma.InputJsonValue,
            difficulty: data.difficulty || "MEDIUM",
            durationMinutes:
              validContent.durationMinutes || data.durationMinutes || 20,
            totalMarks: authoritativeTotalMarks,
            instructions: validContent.instructions || null,
            status: "DRAFT",
            questions: validContent.questions,
          },
          tx,
        );

        await ContentSyncService.syncResource(
          {
            teacherId,
            type: "QUIZ",
            resourceId: created.id,
            title: created.title,
            subject: created.subject,
            topic: created.topic,
            difficulty: created.difficulty,
            classId: created.classId,
            status: created.status,
            archivedAt: created.archivedAt,
          },
          tx,
        );

        return created;
      },
    });

    return QuizRepository.findByIdAndTeacherId(quiz.id, teacherId);
  }

  static async updateQuiz(
    teacherId: string,
    quizId: string,
    data: UpdateQuizRequest,
  ) {
    const quiz = await QuizRepository.findByIdAndTeacherId(
      quizId,
      teacherId,
    );
    if (!quiz) {
      const error: ServiceError = new Error(
        "Quiz not found or unauthorized",
      );
      error.statusCode = 404;
      throw error;
    }

    let calculatedTotalMarks: number | undefined = undefined;
    if (data.questions) {
      calculatedTotalMarks = data.questions.reduce(
        (sum, q) => sum + (q.marks || 1),
        0,
      );
    }

    return prisma.$transaction(
      async (tx) => {
        const updated = await QuizRepository.update(
          quizId,
          {
            title: data.title,
            instructions: data.instructions,
            durationMinutes: data.durationMinutes,
            totalMarks: calculatedTotalMarks,
            status: data.status,
            questions: data.questions,
          },
          tx,
        );

        await ContentSyncService.syncResource(
          {
            teacherId,
            type: "QUIZ",
            resourceId: updated.id,
            title: updated.title,
            subject: updated.subject,
            topic: updated.topic,
            difficulty: updated.difficulty,
            classId: updated.classId,
            status: updated.status,
            archivedAt: updated.archivedAt,
          },
          tx,
        );

        return updated;
      },
      { maxWait: 15000, timeout: 30000 },
    );
  }

  static async archiveQuiz(teacherId: string, quizId: string) {
    const quiz = await QuizRepository.findByIdAndTeacherId(
      quizId,
      teacherId,
    );
    if (!quiz) {
      const error: ServiceError = new Error(
        "Quiz not found or unauthorized",
      );
      error.statusCode = 404;
      throw error;
    }

    return prisma.$transaction(
      async (tx) => {
        const archived = await QuizRepository.archive(quizId, tx);

        await ContentSyncService.syncResource(
          {
            teacherId,
            type: "QUIZ",
            resourceId: archived.id,
            title: archived.title,
            subject: archived.subject,
            topic: archived.topic,
            difficulty: archived.difficulty,
            classId: archived.classId,
            status: archived.status,
            archivedAt: archived.archivedAt,
          },
          tx,
        );

        return archived;
      },
      { maxWait: 15000, timeout: 30000 },
    );
  }


  static formatQuizDTO(raw: {
    id: string;
    teacherId: string;
    classId: string;
    generationRequestId?: string | null;
    generationRequest?: { status?: string | null; provider?: string | null; outputMetadata?: unknown; completedAt?: Date | string | null } | null;
    title: string;
    subject: string;
    topic: string;
    curriculumBoard?: string | null;
    provenance?: unknown;
    difficulty: string;
    durationMinutes: number;
    totalMarks: number;
    instructions?: string | null;
    status: string;
    questions?: Array<{
      id: string;
      quizId: string;
      position: number;
      type: string;
      question: string;
      options?: string[];
      correctAnswer: string;
      explanation?: string | null;
      marks: number;
      difficulty: string;
      createdAt: Date | string;
      updatedAt: Date | string;
    }>;
    createdAt: Date | string;
    updatedAt: Date | string;
    archivedAt?: Date | string | null;
  }): QuizDTO {
    return {
      id: raw.id,
      teacherId: raw.teacherId,
      classId: raw.classId,
      generationRequestId: raw.generationRequestId || null,
      generationSummary: toGenerationSummary(raw.generationRequest),
      title: raw.title,
      subject: raw.subject,
      topic: raw.topic,
      curriculumBoard: raw.curriculumBoard || null,
      provenance: readResourceProvenance(raw.provenance, raw.curriculumBoard),
      difficulty: raw.difficulty,
      durationMinutes: raw.durationMinutes,
      totalMarks: raw.totalMarks,
      instructions: raw.instructions || null,
      status: raw.status,
      questions: (raw.questions || []).map((q) => ({
        id: q.id,
        quizId: q.quizId,
        position: q.position,
        type: q.type as QuizDTO["questions"][0]["type"],
        question: q.question,
        options: q.options || [],
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || null,
        marks: q.marks,
        difficulty: q.difficulty as QuizDTO["questions"][0]["difficulty"],
        createdAt:
          q.createdAt instanceof Date ? q.createdAt.toISOString() : q.createdAt,
        updatedAt:
          q.updatedAt instanceof Date ? q.updatedAt.toISOString() : q.updatedAt,
      })),
      createdAt:
        raw.createdAt instanceof Date
          ? raw.createdAt.toISOString()
          : raw.createdAt,
      updatedAt:
        raw.updatedAt instanceof Date
          ? raw.updatedAt.toISOString()
          : raw.updatedAt,
      archivedAt:
        raw.archivedAt instanceof Date
          ? raw.archivedAt.toISOString()
          : raw.archivedAt || null,
    };
  }
}
