
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();

const EXAM_ID = "09850bd9-7513-4fed-85e9-443b71affcbc";
const CENTRE_ID = "18957119-f15b-47d6-a882-cf13557d0803";

async function main() {
  const examCentre = await prisma.examCentre.findUnique({
    where: {
      examId_centreId: {
        examId: EXAM_ID,
        centreId: CENTRE_ID,
      },
    },
  });

  if (!examCentre || !examCentre.isAvailable) {
    throw new Error("Test examination centre is missing or unavailable");
  }

  if (examCentre.capacity - examCentre.allocatedCount < 501) {
    throw new Error("Insufficient centre capacity for 501 test applications");
  }

  const candidates = Array.from({ length: 501 }, (_, i) => {
    const id = randomUUID();

    return {
      id,
      name: `Allocation Test Candidate ${i + 1}`,
      email: `allocation-test-${id}@example.com`,
    };
  });

  const applications = candidates.map((candidate, i) => ({
    id: randomUUID(),
    candidateId: candidate.id,
    examId: EXAM_ID,
    status: "ACCEPTED" as const,
    submittedAt: new Date(Date.now() + i),
  }));

  const preferences = applications.map((application) => ({
    applicationId: application.id,
    preferredCity: "Hyderabad",
    preferredCentreId: CENTRE_ID,
    requiresAccessibility: false,
  }));

  await prisma.$transaction(async (tx) => {
    await tx.candidate.createMany({ data: candidates });
    await tx.application.createMany({ data: applications });
    await tx.applicationPreference.createMany({ data: preferences });
  });

  console.log("Test data created successfully");
  console.log("Candidates:", candidates.length);
  console.log("Applications:", applications.length);
  console.log("Preferences:", preferences.length);
  console.log("Exam ID:", EXAM_ID);
  console.log("Centre ID:", CENTRE_ID);
}

main()
  .catch((error) => {
    console.error("Test data creation failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
