
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();

const APPLICATION_COUNT = 500;
const API_URL = "http://localhost:5000/api/allocations";

async function main() {
  console.log("\nParikshaHub Allocation Load Test\n");

  const suffix = randomUUID().slice(0, 8);
  const examId = randomUUID();
  const centreId = randomUUID();

  // 1. Create a separate examination.
  const exam = await prisma.exam.create({
    data: {
      id: examId,
      title: `Load Test Examination ${suffix}`,
      code: `LOAD-${suffix}`,
      description: "Isolated allocation performance test",
      applicationStart: new Date("2026-12-01T00:00:00Z"),
      applicationEnd: new Date("2027-01-01T00:00:00Z"),
      examDate: new Date("2027-01-15T00:00:00Z"),
      status: "PUBLISHED",
    },
  });

  // 2. Create a separate examination centre.
  const centre = await prisma.centre.create({
    data: {
      id: centreId,
      name: `Load Test Centre ${suffix}`,
      code: `LTC-${suffix}`,
      city: "Hyderabad",
      address: "Load Test Centre, Hyderabad",
      hasAccessibilityFacilities: true,
    },
  });

  await prisma.examCentre.create({
    data: {
      examId: exam.id,
      centreId: centre.id,
      capacity: 600,
      accessibleSeatCapacity: 50,
    },
  });

  // 3. Generate 500 candidates and applications.
  const candidates = Array.from(
    { length: APPLICATION_COUNT },
    (_, i) => {
      const id = randomUUID();

      return {
        id,
        name: `Load Test Candidate ${i + 1}`,
        email: `load-${suffix}-${id}@example.com`,
      };
    }
  );

  const applications = candidates.map((candidate, i) => ({
    id: randomUUID(),
    candidateId: candidate.id,
    examId: exam.id,
    status: "ACCEPTED" as const,
    submittedAt: new Date(Date.now() + i),
  }));

  const preferences = applications.map((application) => ({
    applicationId: application.id,
    preferredCity: "Hyderabad",
    preferredCentreId: centre.id,
    requiresAccessibility: false,
  }));

  const seedStart = Date.now();

  await prisma.$transaction(async (tx) => {
    await tx.candidate.createMany({ data: candidates });
    await tx.application.createMany({ data: applications });
    await tx.applicationPreference.createMany({ data: preferences });
  });

  const seedDuration = Date.now() - seedStart;

  console.log("Test data created.");
  console.log("Applications:", APPLICATION_COUNT);
  console.log("Exam:", exam.code);
  console.log("Centre capacity:", 600);

  // 4. Measure actual allocation API execution time.
  console.log("\nStarting allocation...");

  const allocationStart = Date.now();

  const response = await fetch(
    `${API_URL}/exams/${exam.id}/allocate`,
    { method: "POST" }
  );

  const allocationDuration = Date.now() - allocationStart;

  const responseBody = await response.json();

  if (!response.ok) {
    throw new Error(
      `Allocation API failed (${response.status}): ${JSON.stringify(responseBody)}`
    );
  }

  // 5. Verify persisted results.
  const job = await prisma.allocationJob.findUnique({
    where: { examId: exam.id },
  });

  const allocations = await prisma.examAllocation.findMany({
    where: {
      application: { examId: exam.id },
      status: "ALLOCATED",
    },
    select: {
      applicationId: true,
      examCentreId: true,
      seatNumber: true,
    },
  });

  const uniqueApplications = new Set(
    allocations.map((allocation) => allocation.applicationId)
  );

  const uniqueSeats = new Set(
    allocations.map((allocation) => allocation.seatNumber)
  );

  const testExamCentre = await prisma.examCentre.findUnique({
    where: {
      examId_centreId: {
        examId: exam.id,
        centreId: centre.id,
      },
    },
    select: { id: true },
  });

  const allAtTestCentre =
    testExamCentre !== null &&
    allocations.every(
      (allocation) => allocation.examCentreId === testExamCentre.id
    );

  if (!job) {
    throw new Error("Allocation job was not found after API execution");
  }

  const throughput =
    allocationDuration > 0
      ? (allocations.length / (allocationDuration / 1000)).toFixed(2)
      : "N/A";

  console.log("\n========== LOAD TEST RESULTS ==========");
  console.log("Applications submitted:", APPLICATION_COUNT);
  console.log("Job status:", job.status);
  console.log("Processed:", job.processedCount);
  console.log("Allocated:", job.allocatedCount);
  console.log("Failed:", job.failedCount);
  console.log("Database allocations:", allocations.length);
  console.log("Unique applications:", uniqueApplications.size);
  console.log("Unique seats:", uniqueSeats.size);
  console.log("All allocations at test centre:", allAtTestCentre);
  console.log("Data setup time:", `${seedDuration} ms`);
  console.log("Allocation API time:", `${allocationDuration} ms`);
  console.log("Throughput:", `${throughput} applications/second`);

  const passed =
    job.status === "COMPLETED" &&
    job.processedCount === APPLICATION_COUNT &&
    job.allocatedCount === APPLICATION_COUNT &&
    job.failedCount === 0 &&
    allocations.length === APPLICATION_COUNT &&
    uniqueApplications.size === APPLICATION_COUNT &&
    uniqueSeats.size === APPLICATION_COUNT &&
    allAtTestCentre;

  console.log(
    "\nLoad test result:",
    passed ? "PASS" : "FAIL"
  );

  if (!passed) {
    throw new Error("Load test verification failed");
  }
}

main()
  .catch((error) => {
    console.error("\nLoad test failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
