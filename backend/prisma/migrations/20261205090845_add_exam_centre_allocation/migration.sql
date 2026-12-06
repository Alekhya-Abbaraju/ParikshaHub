-- CreateEnum
CREATE TYPE "AllocationStatus" AS ENUM ('ALLOCATED', 'CANCELLED');

-- CreateTable
CREATE TABLE "Centre" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "hasAccessibilityFacilities" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Centre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamCentre" (
    "id" TEXT NOT NULL,
    "examId" TEXT NOT NULL,
    "centreId" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "accessibleSeatCapacity" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamCentre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationPreference" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "preferredCity" TEXT,
    "preferredCentreId" TEXT,
    "requiresAccessibility" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApplicationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExamAllocation" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "examCentreId" TEXT NOT NULL,
    "seatNumber" INTEGER NOT NULL,
    "status" "AllocationStatus" NOT NULL DEFAULT 'ALLOCATED',
    "allocatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamAllocation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Centre_code_key" ON "Centre"("code");

-- CreateIndex
CREATE INDEX "ExamCentre_examId_idx" ON "ExamCentre"("examId");

-- CreateIndex
CREATE INDEX "ExamCentre_centreId_idx" ON "ExamCentre"("centreId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamCentre_examId_centreId_key" ON "ExamCentre"("examId", "centreId");

-- CreateIndex
CREATE UNIQUE INDEX "ApplicationPreference_applicationId_key" ON "ApplicationPreference"("applicationId");

-- CreateIndex
CREATE INDEX "ApplicationPreference_preferredCity_idx" ON "ApplicationPreference"("preferredCity");

-- CreateIndex
CREATE UNIQUE INDEX "ExamAllocation_applicationId_key" ON "ExamAllocation"("applicationId");

-- CreateIndex
CREATE INDEX "ExamAllocation_examCentreId_idx" ON "ExamAllocation"("examCentreId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamAllocation_examCentreId_seatNumber_key" ON "ExamAllocation"("examCentreId", "seatNumber");

-- AddForeignKey
ALTER TABLE "ExamCentre" ADD CONSTRAINT "ExamCentre_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamCentre" ADD CONSTRAINT "ExamCentre_centreId_fkey" FOREIGN KEY ("centreId") REFERENCES "Centre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationPreference" ADD CONSTRAINT "ApplicationPreference_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationPreference" ADD CONSTRAINT "ApplicationPreference_preferredCentreId_fkey" FOREIGN KEY ("preferredCentreId") REFERENCES "Centre"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamAllocation" ADD CONSTRAINT "ExamAllocation_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExamAllocation" ADD CONSTRAINT "ExamAllocation_examCentreId_fkey" FOREIGN KEY ("examCentreId") REFERENCES "ExamCentre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
