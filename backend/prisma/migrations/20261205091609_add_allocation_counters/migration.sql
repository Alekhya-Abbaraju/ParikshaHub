-- AlterTable
ALTER TABLE "ExamCentre" ADD COLUMN     "accessibleAllocatedCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "allocatedCount" INTEGER NOT NULL DEFAULT 0;
