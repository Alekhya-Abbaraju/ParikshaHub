
import prisma from "../config/database";
import { Prisma, HubBatchStatus } from "@prisma/client";

interface BatchRecord {
  candidateId: string;
  examId: string;
}

interface StartBatchInput {
  hubId: string;
  batchHash: string;
  totalChunks: number;
}

export const startHubBatch = async (input: StartBatchInput) => {
  const existing = await prisma.hubBatch.findUnique({
    where: { batchHash: input.batchHash },
    include: { _count: { select: { chunks: true } } },
  });

  if (existing) {
    if (existing.totalChunks !== input.totalChunks) {
      throw new Error("BATCH_METADATA_MISMATCH");
    }

    return {
      batch: existing,
      duplicate: true,
      receivedChunks: existing._count.chunks,
    };
  }

  const batch = await prisma.hubBatch.create({
    data: {
      hubId: input.hubId,
      batchHash: input.batchHash,
      totalChunks: input.totalChunks,
    },
  });

  return { batch, duplicate: false, receivedChunks: 0 };
};

export const uploadHubBatchChunk = async (
  batchId: string,
  chunkIndex: number,
  records: BatchRecord[]
) => {
  const batch = await prisma.hubBatch.findUnique({
    where: { id: batchId },
  });

  if (!batch) throw new Error("BATCH_NOT_FOUND");
  if (batch.status === HubBatchStatus.COMPLETED) {
    throw new Error("BATCH_ALREADY_COMPLETED");
  }

  if (
    chunkIndex < 0 ||
    chunkIndex >= batch.totalChunks ||
    !Number.isInteger(chunkIndex)
  ) {
    throw new Error("INVALID_CHUNK_INDEX");
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("INVALID_CHUNK_RECORDS");
  }

  // createMany + skipDuplicates makes chunk retries idempotent.
  await prisma.hubBatchChunk.createMany({
    data: [{
      batchId,
      chunkIndex,
      records: records as unknown as Prisma.InputJsonValue,
    }],
    skipDuplicates: true,
  });

  const receivedChunks = await prisma.hubBatchChunk.count({
    where: { batchId },
  });

  return {
    batchId,
    receivedChunks,
    totalChunks: batch.totalChunks,
    complete: receivedChunks === batch.totalChunks,
  };
};

export const completeHubBatch = async (batchId: string) => {
  return prisma.$transaction(async (tx) => {
    const batch = await tx.hubBatch.findUnique({
      where: { id: batchId },
      include: {
        chunks: { orderBy: { chunkIndex: "asc" } },
      },
    });

    if (!batch) throw new Error("BATCH_NOT_FOUND");

    if (batch.status === HubBatchStatus.COMPLETED) {
      return {
        batchId,
        status: "COMPLETED",
        duplicate: true,
        createdApplications: 0,
      };
    }

    if (batch.chunks.length !== batch.totalChunks) {
      throw new Error("BATCH_INCOMPLETE");
    }

    for (let i = 0; i < batch.totalChunks; i++) {
      if (batch.chunks[i]?.chunkIndex !== i) {
        throw new Error("BATCH_INCOMPLETE");
      }
    }

    const records = batch.chunks.flatMap((chunk) => {
      if (!Array.isArray(chunk.records)) {
        throw new Error("INVALID_BATCH_DATA");
      }
      return chunk.records as unknown as BatchRecord[];
    });

    for (const record of records) {
      if (
        !record ||
        typeof record.candidateId !== "string" ||
        typeof record.examId !== "string"
      ) {
        throw new Error("INVALID_BATCH_DATA");
      }
    }

    const result = await tx.application.createMany({
      data: records.map((record) => ({
        candidateId: record.candidateId,
        examId: record.examId,
      })),
      skipDuplicates: true,
    });

    await tx.hubBatch.update({
      where: { id: batchId },
      data: { status: HubBatchStatus.COMPLETED },
    });

    return {
      batchId,
      status: "COMPLETED",
      duplicate: false,
      createdApplications: result.count,
      submittedRecords: records.length,
    };
  });
};
