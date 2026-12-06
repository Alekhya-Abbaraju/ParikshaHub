import { describe, it, expect } from "vitest";
import prisma from "../src/config/database";
import { allocateApplication } from "../src/service/allocation.service";

describe("allocateApplication", () => {
  it("should allocate an accepted application only once", async () => {
    const candidate = await prisma.candidate.create({
      data: {
        name: "Allocation Test Candidate",
        email: `allocation-test-${Date.now()}@example.com`,
      },
    });

    const application = await prisma.application.create({
      data: {
        candidateId: candidate.id,
        examId: "09850bd9-7513-4fed-85e9-443b71affcbc",
        status: "ACCEPTED",
      },
    });

    await prisma.applicationPreference.create({
      data: {
        applicationId: application.id,
        requiresAccessibility: false,
      },
    });

    const firstAllocation = await allocateApplication(application.id);
    const secondAllocation = await allocateApplication(application.id);

    expect(firstAllocation.id).toBe(secondAllocation.id);

    const allocationCount = await prisma.examAllocation.count({
      where: { applicationId: application.id },
    });

    expect(allocationCount).toBe(1);
  });
});
it("should reject applications that are not accepted", async () => {
  const candidate = await prisma.candidate.create({
    data: {
      name: "Rejected Test Candidate",
      email: `rejected-test-${Date.now()}@example.com`,
    },
  });

  const application = await prisma.application.create({
    data: {
      candidateId: candidate.id,
      examId: "09850bd9-7513-4fed-85e9-443b71affcbc",
      status: "SUBMITTED",
    },
  });

  await expect(
    allocateApplication(application.id)
  ).rejects.toThrow("APPLICATION_NOT_ACCEPTED");

  const allocationCount = await prisma.examAllocation.count({
    where: { applicationId: application.id },
  });

  expect(allocationCount).toBe(0);
});
it("should reject an application that does not exist", async () => {
  await expect(
    allocateApplication("00000000-0000-0000-0000-000000000000")
  ).rejects.toThrow("APPLICATION_NOT_FOUND");
});
it("should allocate accessibility-required applications to an accessible centre", async () => {
  const candidate = await prisma.candidate.create({
    data: {
      name: "Accessibility Test Candidate",
      email: `accessibility-test-${Date.now()}@example.com`,
    },
  });

  const application = await prisma.application.create({
    data: {
      candidateId: candidate.id,
      examId: "09850bd9-7513-4fed-85e9-443b71affcbc",
      status: "ACCEPTED",
    },
  });

  await prisma.applicationPreference.create({
    data: {
      applicationId: application.id,
      requiresAccessibility: true,
    },
  });

  const allocation = await allocateApplication(application.id);

  expect(allocation.examCentreId).toBe(
    "4444f057-1711-4f00-ac54-6cda62dda693"
  );
});
it("should reject accessibility allocation when no eligible centre exists", async () => {
  const candidate = await prisma.candidate.create({
    data: {
      name: "No Accessible Centre Candidate",
      email: `no-accessible-${Date.now()}@example.com`,
    },
  });

  const application = await prisma.application.create({
    data: {
      candidateId: candidate.id,
      examId: "09850bd9-7513-4fed-85e9-443b71affcbc",
      status: "ACCEPTED",
    },
  });

  await prisma.applicationPreference.create({
    data: {
      applicationId: application.id,
      requiresAccessibility: true,
    },
  });

  await prisma.examCentre.update({
    where: { id: "4444f057-1711-4f00-ac54-6cda62dda693" },
    data: { isAvailable: false },
  });

  try {
    await expect(
      allocateApplication(application.id)
    ).rejects.toThrow("NO_ACCESSIBLE_CENTRE_AVAILABLE");
  } finally {
    await prisma.examCentre.update({
      where: { id: "4444f057-1711-4f00-ac54-6cda62dda693" },
      data: { isAvailable: true },
    });
  }
});
const createTestCandidate = async (name: string) => {
  return prisma.candidate.create({
    data: {
      name,
      email: `${name.toLowerCase().replace(/\s/g, "-")}-${Date.now()}-${Math.random()}@example.com`,
    },
  });
};