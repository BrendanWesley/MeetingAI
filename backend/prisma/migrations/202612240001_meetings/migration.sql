-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "meetingai";

-- CreateEnum
CREATE TYPE "meetingai"."SourceType" AS ENUM ('PASTE', 'TXT', 'PDF', 'DOCX');

-- CreateTable
CREATE TABLE "meetingai"."Meeting" (
    "id" UUID NOT NULL,
    "title" VARCHAR(300) NOT NULL,
    "meetingDate" DATE,
    "sourceType" "meetingai"."SourceType" NOT NULL,
    "originalFileName" VARCHAR(512),
    "wordCount" INTEGER NOT NULL,
    "characterCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Meeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meetingai"."Transcript" (
    "id" UUID NOT NULL,
    "meetingId" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Transcript_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meetingai"."AiAnalysis" (
    "id" UUID NOT NULL,
    "meetingId" UUID NOT NULL,
    "summary" TEXT NOT NULL,
    "modelName" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiAnalysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meetingai"."Decision" (
    "id" UUID NOT NULL,
    "analysisId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "decisionText" TEXT NOT NULL,
    "evidence" TEXT,
    "evidenceVerified" BOOLEAN NOT NULL DEFAULT false,
    "evidenceRange" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Decision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meetingai"."ActionItem" (
    "id" UUID NOT NULL,
    "analysisId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "task" TEXT NOT NULL,
    "assignee" TEXT,
    "deadline" TEXT,
    "evidence" TEXT,
    "evidenceVerified" BOOLEAN NOT NULL DEFAULT false,
    "evidenceRange" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActionItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "meetingai"."OpenQuestion" (
    "id" UUID NOT NULL,
    "analysisId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "question" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OpenQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Meeting_createdAt_id_idx" ON "meetingai"."Meeting"("createdAt", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Transcript_meetingId_key" ON "meetingai"."Transcript"("meetingId");

-- CreateIndex
CREATE UNIQUE INDEX "AiAnalysis_meetingId_key" ON "meetingai"."AiAnalysis"("meetingId");

-- CreateIndex
CREATE UNIQUE INDEX "Decision_analysisId_position_key" ON "meetingai"."Decision"("analysisId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "ActionItem_analysisId_position_key" ON "meetingai"."ActionItem"("analysisId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "OpenQuestion_analysisId_position_key" ON "meetingai"."OpenQuestion"("analysisId", "position");

-- AddForeignKey
ALTER TABLE "meetingai"."Transcript" ADD CONSTRAINT "Transcript_meetingId_fkey" FOREIGN KEY ("meetingId") REFERENCES "meetingai"."Meeting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meetingai"."AiAnalysis" ADD CONSTRAINT "AiAnalysis_meetingId_fkey" FOREIGN KEY ("meetingId") REFERENCES "meetingai"."Meeting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meetingai"."Decision" ADD CONSTRAINT "Decision_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "meetingai"."AiAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meetingai"."ActionItem" ADD CONSTRAINT "ActionItem_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "meetingai"."AiAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "meetingai"."OpenQuestion" ADD CONSTRAINT "OpenQuestion_analysisId_fkey" FOREIGN KEY ("analysisId") REFERENCES "meetingai"."AiAnalysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Prisma connects as the table owner. No public Data API policies.
REVOKE ALL ON SCHEMA meetingai FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA meetingai FROM PUBLIC;
DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON SCHEMA meetingai FROM %I', api_role);
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA meetingai FROM %I', api_role);
    END IF;
  END LOOP;
END $$;

ALTER TABLE meetingai."Meeting" ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetingai."Transcript" ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetingai."AiAnalysis" ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetingai."Decision" ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetingai."ActionItem" ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetingai."OpenQuestion" ENABLE ROW LEVEL SECURITY;
