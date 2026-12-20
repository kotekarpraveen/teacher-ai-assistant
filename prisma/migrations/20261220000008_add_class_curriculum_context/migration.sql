ALTER TABLE "Class"
  ADD COLUMN "medium" TEXT NOT NULL DEFAULT 'English',
  ADD COLUMN "subject" TEXT,
  ADD COLUMN "textbookName" TEXT,
  ADD COLUMN "textbookEdition" TEXT;
