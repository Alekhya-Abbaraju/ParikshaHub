-- CreateEnum
CREATE TYPE "AdmitCardStatus" AS ENUM ('PENDING', 'GENERATING', 'GENERATED', 'FAILED');

-- CreateTable
CREATE TABLE "AdmitCard" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "status" "AdmitCardStatus" NOT NULL DEFAULT 'PENDING',
    "fileUrl" TEXT,
    "generatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmitCard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCard_applicationId_key" ON "AdmitCard"("applicationId");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCard_rollNumber_key" ON "AdmitCard"("rollNumber");

-- AddForeignKey
ALTER TABLE "AdmitCard" ADD CONSTRAINT "AdmitCard_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
