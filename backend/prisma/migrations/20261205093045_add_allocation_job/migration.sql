-- CreateEnum
CREATE TYPE "AllocationJobStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "AllocationJob" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "status" "AllocationJobStatus" NOT NULL DEFAULT 'PENDING',
    "currentPhase" TEXT NOT NULL DEFAULT 'ACCESSIBILITY',
    "cursorId" TEXT,
    "processedCount" INTEGER NOT NULL DEFAULT 0,
    "allocatedCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AllocationJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AllocationJob_examId_key" ON "AllocationJob"("examId");

-- CreateIndex
CREATE INDEX "AllocationJob_status_idx" ON "AllocationJob"("status");

-- AddForeignKey
ALTER TABLE "AllocationJob" ADD CONSTRAINT "AllocationJob_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
