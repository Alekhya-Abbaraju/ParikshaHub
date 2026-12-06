/*
  Warnings:

  - A unique constraint covering the columns `[applicationId,version]` on the table `AdmitCard` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "AdmitCardStatus" ADD VALUE 'INVALIDATED';

-- DropIndex
DROP INDEX "AdmitCard_applicationId_key";

-- AlterTable
ALTER TABLE "AdmitCard" ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "NotificationLog" ALTER COLUMN "paymentId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "AdmitCard_applicationId_idx" ON "AdmitCard"("applicationId");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCard_applicationId_version_key" ON "AdmitCard"("applicationId", "version");
