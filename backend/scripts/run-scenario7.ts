import "dotenv/config";
import { PrismaClient, ExamStatus } from "@prisma/client";
import { randomUUID } from "crypto";

const prisma = new PrismaClient();
const API = process.env.API_URL || "http://localhost:5000";
const runId = randomUUID();

async function request(path: string, method: string, body?: unknown) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await response.json() as any;

  if (!response.ok || data.success === false) {
    throw new Error(`${method} ${path} failed: ${JSON.stringify(data)}`);
  }

  return data.data;
}

function check(condition: boolean, message: string) {
  if (!condition) throw new Error(`FAILED: ${message}`);
  console.log(`PASS: ${message}`);
}

async function main() {
  console.log("\n=== SCENARIO 7: RESUMABLE HUB BATCH UPLOAD ===\n");

  const candidateA = await prisma.candidate.create({
    data: {
      name: `Scenario 7 Candidate A ${runId.slice(0, 8)}`,
      email: `scenario7-a-${runId}@test.local`,
    },
  });

  const candidateB = await prisma.candidate.create({
    data: {
      name: `Scenario 7 Candidate B ${runId.slice(0, 8)}`,
      email: `scenario7-b-${runId}@test.local`,
    },
  });

  const now = new Date();
  const exam = await prisma.exam.create({
    data: {
      title: `Scenario 7 Test ${runId.slice(0, 8)}`,
      code: `S7-${runId}`,
      applicationStart: new Date(now.getTime() - 86400000),
      applicationEnd: new Date(now.getTime() + 30 * 86400000),
      examDate: new Date(now.getTime() + 60 * 86400000),
      status: ExamStatus.PUBLISHED,
    },
  });

  const batchHash = `SCENARIO7-${runId}`;
  let batchId = "";

  try {
    // 1. Hub A starts the batch.
    const started = await request("/api/hub-batches", "POST", {
      hubId: "HUB-A",
      batchHash,
      totalChunks: 2,
    });

    batchId = started.batch.id;
    check(started.duplicate === false, "New batch created");

    // 2. Upload first chunk.
    const chunk0 = await request(
      `/api/hub-batches/${batchId}/chunks`,
      "POST",
      {
        chunkIndex: 0,
        records: [{ candidateId: candidateA.id, examId: exam.id }],
      }
    );

    check(chunk0.receivedChunks === 1 && !chunk0.complete,
      "First chunk persisted; upload remains incomplete");

    // 3. Simulate interruption: Hub A resumes.
    const resumed = await request("/api/hub-batches", "POST", {
      hubId: "HUB-A",
      batchHash,
      totalChunks: 2,
    });

    check(resumed.batch.id === batchId &&
      resumed.duplicate === true &&
      resumed.receivedChunks === 1,
      "Interrupted upload resumes with existing chunk");

    // 4. Hub B uploads the same batch twice.
    const hubBFirst = await request("/api/hub-batches", "POST", {
      hubId: "HUB-B",
      batchHash,
      totalChunks: 2,
    });

    const hubBSecond = await request("/api/hub-batches", "POST", {
      hubId: "HUB-B",
      batchHash,
      totalChunks: 2,
    });

    check(hubBFirst.batch.id === batchId &&
      hubBSecond.batch.id === batchId &&
      hubBFirst.duplicate === true &&
      hubBSecond.duplicate === true,
      "Duplicate uploads from another hub reuse the same batch");

    // 5. Upload the remaining chunk.
    const chunk1 = await request(
      `/api/hub-batches/${batchId}/chunks`,
      "POST",
      {
        chunkIndex: 1,
        records: [{ candidateId: candidateB.id, examId: exam.id }],
      }
    );

    check(chunk1.receivedChunks === 2 && chunk1.complete === true,
      "Remaining chunk received; batch is complete");

    // 6. Finalize once.
    const completed = await request(
      `/api/hub-batches/${batchId}/complete`,
      "POST"
    );

    check(completed.status === "COMPLETED" &&
      completed.createdApplications === 2 &&
      completed.duplicate === false,
      "Batch finalized; exactly two applications created");

    // 7. Retry finalization.
    const retried = await request(
      `/api/hub-batches/${batchId}/complete`,
      "POST"
    );

    check(retried.duplicate === true &&
      retried.createdApplications === 0,
      "Repeated finalization creates no additional applications");

    // 8. Verify persistent database state.
    const [countA, countB, batchCount] = await Promise.all([
      prisma.application.count({
        where: { candidateId: candidateA.id, examId: exam.id },
      }),
      prisma.application.count({
        where: { candidateId: candidateB.id, examId: exam.id },
      }),
      prisma.hubBatch.count({ where: { batchHash } }),
    ]);

    check(countA === 1 && countB === 1,
      "Database contains exactly one application per candidate");

    check(batchCount === 1,
      "Database contains exactly one batch for the batch hash");

    console.log("\n=== SCENARIO 7 PASSED ===");
    console.log({ batchId, examId: exam.id, countA, countB, batchCount });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("\n=== SCENARIO 7 FAILED ===");
  console.error(error);
  process.exitCode = 1;
  prisma.$disconnect();
});
