-- AlterTable
ALTER TABLE "ExamCentre" ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "isAvailable" BOOLEAN NOT NULL DEFAULT true;
