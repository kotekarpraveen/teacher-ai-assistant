CREATE TABLE "TeacherFeedback" (
  "id" TEXT NOT NULL,
  "teacherId" TEXT NOT NULL,
  "rating" INTEGER NOT NULL,
  "category" TEXT NOT NULL,
  "comment" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TeacherFeedback_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "TeacherFeedback_teacherId_createdAt_idx"
  ON "TeacherFeedback"("teacherId", "createdAt");

ALTER TABLE "TeacherFeedback"
  ADD CONSTRAINT "TeacherFeedback_teacherId_fkey"
  FOREIGN KEY ("teacherId") REFERENCES "User"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
