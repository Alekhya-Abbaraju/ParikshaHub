-- CreateEnum
CREATE TYPE "AnswerSheetStatus" AS ENUM ('UPLOADED', 'SCORED', 'INVALID');

-- CreateTable
CREATE TABLE "AnswerKeyVersion" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "questions" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnswerKeyVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnswerSheet" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "shiftCode" TEXT NOT NULL,
    "imageUrl" TEXT,
    "answers" JSONB NOT NULL,
    "status" "AnswerSheetStatus" NOT NULL DEFAULT 'UPLOADED',
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnswerSheet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NormalizationVersion" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "overallMean" DOUBLE PRECISION NOT NULL,
    "overallStdDev" DOUBLE PRECISION NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NormalizationVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShiftNormalization" (
    "id" TEXT NOT NULL,
    "normalizationVersionId" TEXT NOT NULL,
    "shiftCode" TEXT NOT NULL,
    "mean" DOUBLE PRECISION NOT NULL,
    "stdDev" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "ShiftNormalization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResultRevision" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "answerKeyVersionId" TEXT NOT NULL,
    "normalizationVersionId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResultRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateResult" (
    "id" TEXT NOT NULL,
    "answerSheetId" TEXT NOT NULL,
    "resultRevisionId" TEXT NOT NULL,
    "rawMarks" DOUBLE PRECISION NOT NULL,
    "normalizedMarks" DOUBLE PRECISION NOT NULL,
    "correctCount" INTEGER NOT NULL,
    "wrongCount" INTEGER NOT NULL,
    "blankCount" INTEGER NOT NULL,
    "droppedCount" INTEGER NOT NULL,
    "explanation" JSONB NOT NULL,
    "scoredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AnswerKeyVersion_examId_version_key" ON "AnswerKeyVersion"("examId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerSheet_applicationId_key" ON "AnswerSheet"("applicationId");

-- CreateIndex
CREATE INDEX "AnswerSheet_examId_shiftCode_idx" ON "AnswerSheet"("examId", "shiftCode");

-- CreateIndex
CREATE INDEX "AnswerSheet_status_idx" ON "AnswerSheet"("status");

-- CreateIndex
CREATE UNIQUE INDEX "NormalizationVersion_examId_version_key" ON "NormalizationVersion"("examId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "ShiftNormalization_normalizationVersionId_shiftCode_key" ON "ShiftNormalization"("normalizationVersionId", "shiftCode");

-- CreateIndex
CREATE UNIQUE INDEX "ResultRevision_examId_version_key" ON "ResultRevision"("examId", "version");

-- CreateIndex
CREATE INDEX "CandidateResult_resultRevisionId_normalizedMarks_idx" ON "CandidateResult"("resultRevisionId", "normalizedMarks");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateResult_answerSheetId_resultRevisionId_key" ON "CandidateResult"("answerSheetId", "resultRevisionId");

-- AddForeignKey
ALTER TABLE "AnswerKeyVersion" ADD CONSTRAINT "AnswerKeyVersion_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerSheet" ADD CONSTRAINT "AnswerSheet_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerSheet" ADD CONSTRAINT "AnswerSheet_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NormalizationVersion" ADD CONSTRAINT "NormalizationVersion_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShiftNormalization" ADD CONSTRAINT "ShiftNormalization_normalizationVersionId_fkey" FOREIGN KEY ("normalizationVersionId") REFERENCES "NormalizationVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResultRevision" ADD CONSTRAINT "ResultRevision_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResultRevision" ADD CONSTRAINT "ResultRevision_answerKeyVersionId_fkey" FOREIGN KEY ("answerKeyVersionId") REFERENCES "AnswerKeyVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResultRevision" ADD CONSTRAINT "ResultRevision_normalizationVersionId_fkey" FOREIGN KEY ("normalizationVersionId") REFERENCES "NormalizationVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateResult" ADD CONSTRAINT "CandidateResult_answerSheetId_fkey" FOREIGN KEY ("answerSheetId") REFERENCES "AnswerSheet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateResult" ADD CONSTRAINT "CandidateResult_resultRevisionId_fkey" FOREIGN KEY ("resultRevisionId") REFERENCES "ResultRevision"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
