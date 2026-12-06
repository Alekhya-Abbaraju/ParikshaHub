
import prisma from "../src/config/database";

const EXAM_ID = "09850bd9-7513-4fed-85e9-443b71affcbc";
const EXPECTED_JOB_COUNT = 502;
const ORIGINAL_BATCH_END = new Date("2026-12-05T14:09:00Z");

function check(name: string, passed: boolean, details: string) {
  console.log(`${passed ? "PASS" : "FAIL"} - ${name}: ${details}`);
  if (!passed) {
    throw new Error(`Invariant failed: ${name}`);
  }
}

async function main() {
  console.log("\nScenario 2: Large Allocation Verification\n");

  const job = await prisma.allocationJob.findUnique({
    where: { examId: EXAM_ID },
  });

  if (!job) {
    throw new Error("Scenario 2 allocation job not found");
  }

  check(
    "Allocation job completed",
    job.status === "COMPLETED",
    `status=${job.status}`
  );

  check(
    "Job processed expected applications",
    job.processedCount === EXPECTED_JOB_COUNT &&
      job.allocatedCount === EXPECTED_JOB_COUNT &&
      job.failedCount === 0,
    `processed=${job.processedCount}, allocated=${job.allocatedCount}, failed=${job.failedCount}`
  );

  const failures = await prisma.allocationFailure.count({
    where: {
      jobId: job.id,
      resolvedAt: null,
    },
  });

  check(
    "No unresolved allocation failures",
    failures === 0,
    `unresolvedFailures=${failures}`
  );

  const originalCandidates = await prisma.candidate.findMany({
    where: {
      email: { startsWith: "allocation-test-" },
      applications: {
        some: { examId: EXAM_ID },
      },
    },
    select: {
      id: true,
      applications: {
        where: { examId: EXAM_ID },
        select: { id: true },
      },
    },
  });

  const originalApplications = originalCandidates.flatMap(
    (candidate) => candidate.applications
  );

  const originalAllocations = await prisma.examAllocation.findMany({
    where: {
      applicationId: { in: originalApplications.map((a) => a.id) },
      status: "ALLOCATED",
      allocatedAt: { lt: ORIGINAL_BATCH_END },
    },
    select: {
      applicationId: true,
      seatNumber: true,
    },
  });

  const uniqueApplications = new Set(
    originalAllocations.map((a) => a.applicationId)
  );

  const uniqueSeats = new Set(
    originalAllocations.map((a) => a.seatNumber)
  );

  check(
    "Original seeded batch allocated",
    originalAllocations.length === 501,
    `allocations=${originalAllocations.length}, expected=501`
  );

  check(
    "No duplicate applications or seats in original batch",
    uniqueApplications.size === 501 && uniqueSeats.size === 501,
    `uniqueApplications=${uniqueApplications.size}, uniqueSeats=${uniqueSeats.size}`
  );

  const preExistingAllocation = await prisma.examAllocation.count({
    where: {
      status: "ALLOCATED",
      allocatedAt: { lt: ORIGINAL_BATCH_END },
      application: {
        examId: EXAM_ID,
        candidate: {
          email: { not: { startsWith: "allocation-test-" } },
        },
      },
    },
  });

  check(
    "Original pre-existing candidate allocation",
    preExistingAllocation === 1,
    `preExistingAllocations=${preExistingAllocation}`
  );

  console.log("\nAll Scenario 2 database verification checks passed.");
}

main()
  .catch((error) => {
    console.error("\nScenario 2 verification failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
