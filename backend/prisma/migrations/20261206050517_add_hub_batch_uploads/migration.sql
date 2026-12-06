-- CreateEnum
CREATE TYPE "HubBatchStatus" AS ENUM ('UPLOADING', 'COMPLETED');

-- CreateTable
CREATE TABLE "HubBatch" (
    "id" TEXT NOT NULL,
    "hubId" TEXT NOT NULL,
    "batchHash" TEXT NOT NULL,
    "totalChunks" INTEGER NOT NULL,
    "receivedChunks" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "status" "HubBatchStatus" NOT NULL DEFAULT 'UPLOADING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubBatchChunk" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "records" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HubBatchChunk_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HubBatch_batchHash_key" ON "HubBatch"("batchHash");

-- CreateIndex
CREATE INDEX "HubBatch_hubId_idx" ON "HubBatch"("hubId");

-- CreateIndex
CREATE INDEX "HubBatch_status_idx" ON "HubBatch"("status");

-- CreateIndex
CREATE INDEX "HubBatchChunk_batchId_idx" ON "HubBatchChunk"("batchId");

-- CreateIndex
CREATE UNIQUE INDEX "HubBatchChunk_batchId_chunkIndex_key" ON "HubBatchChunk"("batchId", "chunkIndex");

-- AddForeignKey
ALTER TABLE "HubBatchChunk" ADD CONSTRAINT "HubBatchChunk_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "HubBatch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
