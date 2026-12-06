-- CreateTable
CREATE TABLE "AllocationFailure" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "lastError" TEXT NOT NULL,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AllocationFailure_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AllocationFailure_jobId_idx" ON "AllocationFailure"("jobId");

-- CreateIndex
CREATE INDEX "AllocationFailure_resolvedAt_idx" ON "AllocationFailure"("resolvedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AllocationFailure_jobId_applicationId_key" ON "AllocationFailure"("jobId", "applicationId");

-- AddForeignKey
ALTER TABLE "AllocationFailure" ADD CONSTRAINT "AllocationFailure_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "AllocationJob"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AllocationFailure" ADD CONSTRAINT "AllocationFailure_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
