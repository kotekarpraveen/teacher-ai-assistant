import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ContentSyncService } from "./content-sync.service";
import { persistTrackedGeneration } from "./generation-execution.service";
import { prisma } from "../utils/prisma";

const enabled = process.env.RUN_POSTGRES_INTEGRATION === "true";

describe.skipIf(!enabled)("generation persistence PostgreSQL integration", () => {
  const failureGenerationId = randomUUID();
  const email = `generation-atomicity-${failureGenerationId}@example.test`;
  let teacherId: string | undefined;

  beforeAll(async () => {
    await prisma.$executeRawUnsafe(`
      CREATE OR REPLACE FUNCTION reject_test_generation_completion()
      RETURNS trigger
      LANGUAGE plpgsql
      AS $$
      BEGIN
        IF NEW.id = '${failureGenerationId}' AND NEW.status = 'COMPLETED' THEN
          RAISE EXCEPTION 'forced completion failure for rollback integration test';
        END IF;
        RETURN NEW;
      END;
      $$;
    `);
    await prisma.$executeRawUnsafe(`
      DROP TRIGGER IF EXISTS reject_test_generation_completion_trigger
      ON "GenerationRequest";
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER reject_test_generation_completion_trigger
      BEFORE UPDATE ON "GenerationRequest"
      FOR EACH ROW
      EXECUTE FUNCTION reject_test_generation_completion();
    `);
  });

  afterAll(async () => {
    await prisma.$executeRawUnsafe(`
      DROP TRIGGER IF EXISTS reject_test_generation_completion_trigger
      ON "GenerationRequest";
    `);
    await prisma.$executeRawUnsafe(
      "DROP FUNCTION IF EXISTS reject_test_generation_completion()",
    );
    if (teacherId) {
      await prisma.user.deleteMany({ where: { id: teacherId } });
    }
  });

  it("rolls back lesson and content writes when completion metadata fails in PostgreSQL", async () => {
    const teacher = await prisma.user.create({
      data: {
        email,
        passwordHash: "integration-test-hash",
      },
    });
    teacherId = teacher.id;
    const createdTeacherId = teacher.id;

    const targetClass = await prisma.class.create({
      data: {
        teacherId: createdTeacherId,
        name: "Integration Class",
        grade: "8",
        curriculumBoard: "CBSE",
      },
    });

    const generationRequest = await prisma.generationRequest.create({
      data: {
        id: failureGenerationId,
        teacherId: createdTeacherId,
        contentType: "LESSON",
        provider: "MOCK",
        model: "mock-pedagogy-v1",
        promptVersion: "lesson/integration-test",
        status: "PENDING",
        inputContext: { topic: "Atomicity" },
      },
    });

    const lesson = await prisma.lesson.create({
      data: {
        teacherId: createdTeacherId,
        classId: targetClass.id,
        title: "Original lesson",
        subject: "Science",
        topic: "Atomicity",
        curriculumBoard: "CBSE",
        difficulty: "MEDIUM",
        durationMinutes: 40,
        status: "SAVED",
        content: { title: "Original lesson" },
      },
    });

    await expect(
      persistTrackedGeneration(
        generationRequest.id,
        {
          provider: "MOCK",
          model: "mock-pedagogy-v1",
          latencyMs: 10,
          inputTokens: 12,
          outputTokens: 24,
          estimatedCost: 0,
        },
        {
          outputMetadata: {
            schemaVersion: 1,
            contentType: "LESSON",
            promptVersion: "lesson/integration-test",
            providerPromptVersion: "lesson/provider-integration-test",
            generationMode: "CREATE",
            qualityScore: 95,
            retryCount: 0,
            fallbackUsed: false,
          },
          getMetrics: (result) => ({
            latencyMs: result.latencyMs,
            inputTokens: result.inputTokens,
            outputTokens: result.outputTokens,
            estimatedCost: result.estimatedCost,
          }),
          persistResource: async (tx) => {
            const updated = await tx.lesson.update({
              where: { id: lesson.id },
              data: {
                title: "Regenerated lesson must roll back",
                generationRequestId: generationRequest.id,
                content: { title: "Regenerated lesson must roll back" },
              },
            });

            await ContentSyncService.syncResource(
              {
                teacherId: createdTeacherId,
                type: "LESSON",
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
        },
      ),
    ).rejects.toThrow(
      "forced completion failure for rollback integration test",
    );

    const persistedLesson = await prisma.lesson.findUniqueOrThrow({
      where: { id: lesson.id },
    });
    const persistedGeneration = await prisma.generationRequest.findUniqueOrThrow({
      where: { id: generationRequest.id },
    });
    const syncedContent = await prisma.content.findUnique({
      where: {
        type_resourceId: {
          type: "LESSON",
          resourceId: lesson.id,
        },
      },
    });

    expect(persistedLesson.title).toBe("Original lesson");
    expect(persistedLesson.generationRequestId).toBeNull();
    expect(syncedContent).toBeNull();
    expect(persistedGeneration.status).toBe("FAILED");
    expect(persistedGeneration.errorCode).toBe("RESOURCE_PERSISTENCE_FAILED");
  });
});
