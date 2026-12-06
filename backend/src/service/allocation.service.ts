import prisma from "../config/database";
import { createLockConnection } from "../config/postgresLock";
import { createAdmitCard } from "./admitCard.service";
import { publishCentreReallocationNotification } from "../events/notification.publisher";
interface CreateCentreInput {
  name: string;
  code: string;
  city: string;
  address: string;
  hasAccessibilityFacilities?: boolean;
}

interface ConfigureExamCentreInput {
  examId: string;
  centreId: string;
  capacity: number;
  accessibleSeatCapacity: number;
}

interface SavePreferenceInput {
  applicationId: string;
  preferredCity?: string;
  preferredCentreId?: string;
  requiresAccessibility: boolean;
}

export const createCentre = async (input: CreateCentreInput) => {
  return prisma.centre.create({
    data: {
      name: input.name,
      code: input.code,
      city: input.city,
      address: input.address,
      hasAccessibilityFacilities:
        input.hasAccessibilityFacilities ?? false,
    },
  });
};

export const configureExamCentre = async (
  input: ConfigureExamCentreInput
) => {
  if (!Number.isInteger(input.capacity) || input.capacity <= 0) {
    throw new Error("INVALID_CAPACITY");
  }

  if (
    !Number.isInteger(input.accessibleSeatCapacity) ||
    input.accessibleSeatCapacity < 0 ||
    input.accessibleSeatCapacity > input.capacity
  ) {
    throw new Error("INVALID_ACCESSIBLE_CAPACITY");
  }

  const centre = await prisma.centre.findUnique({
    where: { id: input.centreId },
  });

  if (!centre || !centre.isActive) {
    throw new Error("CENTRE_NOT_AVAILABLE");
  }

  if (
    input.accessibleSeatCapacity > 0 &&
    !centre.hasAccessibilityFacilities
  ) {
    throw new Error("CENTRE_NOT_ACCESSIBLE");
  }

  return prisma.examCentre.upsert({
    where: {
      examId_centreId: {
        examId: input.examId,
        centreId: input.centreId,
      },
    },
    update: {
      capacity: input.capacity,
      accessibleSeatCapacity: input.accessibleSeatCapacity,
    },
    create: {
      examId: input.examId,
      centreId: input.centreId,
      capacity: input.capacity,
      accessibleSeatCapacity: input.accessibleSeatCapacity,
    },
  });
};

export const saveApplicationPreference = async (
  input: SavePreferenceInput
) => {
  const application = await prisma.application.findUnique({
    where: { id: input.applicationId },
    select: { id: true, examId: true },
  });

  if (!application) {
    throw new Error("APPLICATION_NOT_FOUND");
  }

  if (input.preferredCentreId) {
    const configuredCentre = await prisma.examCentre.findUnique({
      where: {
        examId_centreId: {
          examId: application.examId,
          centreId: input.preferredCentreId,
        },
      },
      include: { centre: true },
    });

    if (!configuredCentre || !configuredCentre.centre.isActive) {
      throw new Error("PREFERRED_CENTRE_NOT_AVAILABLE");
    }
  }

  return prisma.applicationPreference.upsert({
    where: { applicationId: input.applicationId },
    update: {
      preferredCity: input.preferredCity,
      preferredCentreId: input.preferredCentreId,
      requiresAccessibility: input.requiresAccessibility,
    },
    create: {
      applicationId: input.applicationId,
      preferredCity: input.preferredCity,
      preferredCentreId: input.preferredCentreId,
      requiresAccessibility: input.requiresAccessibility,
    },
  });
};

// Get all configured centres for an examination
export const getExamCentres = async (examId: string) => {
  return prisma.examCentre.findMany({
    where: { examId },
    include: { centre: true },
    orderBy: [
      { centre: { city: "asc" } },
      { centre: { code: "asc" } },
    ],
  });
};
export const cancelExamCentre = async (
  examId: string,
  centreId: string
) => {
  // Step 1: Cancel the centre and release its allocated seats.
  const result = await prisma.$transaction(async (tx) => {
    const examCentre = await tx.examCentre.findUnique({
      where: {
        examId_centreId: {
          examId,
          centreId,
        },
      },
    });

    if (!examCentre) {
      throw new Error("EXAM_CENTRE_NOT_FOUND");
    }

    // Prevent any new allocations at this centre.
    if (examCentre.isAvailable) {
      await tx.examCentre.update({
        where: { id: examCentre.id },
        data: {
          isAvailable: false,
          cancelledAt: new Date(),
        },
      });
    }

    // Find all allocations associated with this centre.
    const allocations = await tx.examAllocation.findMany({
      where: {
        examCentreId: examCentre.id,
      },
      include: {
        application: {
          include: {
            preference: true,
          },
        },
      },
    });

    const activeAllocations = allocations.filter(
      (allocation) => allocation.status === "ALLOCATED"
    );

    const accessibleCount = activeAllocations.filter(
      (allocation) =>
        allocation.application.preference?.requiresAccessibility
    ).length;

    // Release only currently allocated seats.
    if (activeAllocations.length > 0) {
      await tx.examAllocation.updateMany({
        where: {
          id: {
            in: activeAllocations.map((allocation) => allocation.id),
          },
          status: "ALLOCATED",
        },
        data: {
          status: "CANCELLED",
        },
      });

      await tx.examCentre.update({
        where: { id: examCentre.id },
        data: {
          allocatedCount: {
            decrement: activeAllocations.length,
          },
          accessibleAllocatedCount: {
            decrement: accessibleCount,
          },
        },
      });
    }

    // Include previously cancelled allocations so failed
    // reallocations can be retried on another request.
    return {
      examCentre,
      applicationIds: allocations.map(
        (allocation) => allocation.applicationId
      ),
    };
  });

  // Step 2: Reallocate candidates outside the cancellation transaction.
  const reallocated = [];
  const failed = [];
  for (const applicationId of result.applicationIds) {
    try {
      const allocation = await allocateApplication(applicationId);

      if (allocation) {

        // Invalidate all previously issued admit cards.
        await prisma.admitCard.updateMany({
          where: {
            applicationId,
            status: { not: "INVALIDATED" },
          },
          data: {
            status: "INVALIDATED",
          },
        });

        // Create and queue the replacement admit card.
        const newAdmitCard = await createAdmitCard(applicationId);

        // Notify the candidate about the centre change.
        await publishCentreReallocationNotification({
          examId,
          centreId,
          applicationId,
        });

        console.log(
          "Admit card reissued:",
          newAdmitCard.id,
          "for application:",
          applicationId
        );
    reallocated.push(allocation);

      } else {
        failed.push(applicationId);
      }
    } catch (error) {
      console.error(
        `Reallocation failed for application ${applicationId}:`,
        error
      );
      failed.push(applicationId);
    }
  }
  return {
    centreId,
    cancelled: true,
    reallocatedCount: reallocated.length,
    failedCount: failed.length,
    reallocated,
    failed,
  };
};

export const allocateApplication = async (applicationId: string) => {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      preference: true,
      allocation: true,
    },
  });

  if (!application) {
    throw new Error("APPLICATION_NOT_FOUND");
  }

  if (application.status !== "ACCEPTED") {
    throw new Error("APPLICATION_NOT_ACCEPTED");
  }

  // Idempotency: never allocate an application twice.
  if (application.allocation?.status === "ALLOCATED") {
    return application.allocation;
  }

  const requiresAccessibility =
    application.preference?.requiresAccessibility ?? false;

  const centres = await prisma.examCentre.findMany({
    where: {
      examId: application.examId,
      isAvailable: true,
      centre: { isActive: true },
    },
    include: { centre: true },
  });

  // Deterministic preference ordering.
  centres.sort((a, b) => {
    const preference = application.preference;

    const aPreferredCentre =
      a.centreId === preference?.preferredCentreId ? 1 : 0;
    const bPreferredCentre =
      b.centreId === preference?.preferredCentreId ? 1 : 0;

    if (aPreferredCentre !== bPreferredCentre) {
      return bPreferredCentre - aPreferredCentre;
    }

    const aPreferredCity =
      a.centre.city.toLowerCase() ===
      preference?.preferredCity?.toLowerCase()
        ? 1
        : 0;

    const bPreferredCity =
      b.centre.city.toLowerCase() ===
      preference?.preferredCity?.toLowerCase()
        ? 1
        : 0;

    if (aPreferredCity !== bPreferredCity) {
      return bPreferredCity - aPreferredCity;
    }

    const cityComparison = a.centre.city.localeCompare(b.centre.city);

    if (cityComparison !== 0) return cityComparison;

    return a.centre.code.localeCompare(b.centre.code);
  });

  if (requiresAccessibility) {
    const eligibleCentres = centres.filter(
      (item) =>
        item.centre.hasAccessibilityFacilities &&
        item.accessibleSeatCapacity > 0
    );

    if (eligibleCentres.length === 0) {
      throw new Error("NO_ACCESSIBLE_CENTRE_AVAILABLE");
    }
  }

  // Try centres in deterministic order.
  for (const examCentre of centres) {
    if (
      requiresAccessibility &&
      (!examCentre.centre.hasAccessibilityFacilities ||
        examCentre.accessibleSeatCapacity <= 0)
    ) {
      continue;
    }

    try {
      const allocation = await prisma.$transaction(async (tx) => {
        const reserved = await tx.$queryRaw<Array<{ nextSeatNumber: number }>>`
          UPDATE "ExamCentre"
          SET
            "allocatedCount" = "allocatedCount" + 1,
            "nextSeatNumber" = "nextSeatNumber" + 1,
            "accessibleAllocatedCount" =
              "accessibleAllocatedCount" + ${requiresAccessibility ? 1 : 0},
            "updatedAt" = NOW()
          WHERE
            "id" = ${examCentre.id}
            AND "isAvailable" = true
            AND "allocatedCount" < "capacity"
            AND (
              ${requiresAccessibility}
              OR ("allocatedCount" - "accessibleAllocatedCount") <
                 ("capacity" - "accessibleSeatCapacity")
            )
            AND (
              NOT ${requiresAccessibility}
              OR "accessibleAllocatedCount" < "accessibleSeatCapacity"
            )
          RETURNING "nextSeatNumber"
        `;

        if (reserved.length === 0) {
          return null;
        }

        const existingAllocation = await tx.examAllocation.findUnique({
          where: { applicationId },
        });

        if (existingAllocation) {
          return tx.examAllocation.update({
            where: { applicationId },
            data: {
              examCentreId: examCentre.id,
              seatNumber: reserved[0].nextSeatNumber - 1,
              status: "ALLOCATED",
              allocatedAt: new Date(),
            },
            include: {
              examCentre: {
                include: { centre: true },
              },
            },
          });
        }

        return tx.examAllocation.create({
          data: {
            applicationId,
            examCentreId: examCentre.id,
            seatNumber: reserved[0].nextSeatNumber - 1,
          },
          include: {
            examCentre: {
              include: { centre: true },
            },
          },
        });
      });

      if (allocation) {
        return allocation;
      }
    } catch (error) {
      // Another concurrent request may have allocated this application.
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        const existing = await prisma.examAllocation.findUnique({
          where: { applicationId },
        });

        if (existing) return existing;
      }

      throw error;
    }
  }

  throw new Error(
    requiresAccessibility
      ? "NO_ACCESSIBLE_SEATS_AVAILABLE"
      : "NO_SEATS_AVAILABLE"
  );
};
export const allocateExamBatch = async (examId: string) => {
  const lockClient = await createLockConnection();

  const lockResult = await lockClient.query(
    "SELECT pg_try_advisory_lock(hashtext($1)) AS locked",
    [examId]
  );

  if (!lockResult.rows[0]?.locked) {
    await lockClient.end();
    throw new Error("Allocation is already running for this exam");
  }
 try {
  const batchSize = 500;
  const job = await createAllocationJob(examId);

  if (job.status === "COMPLETED") {
    return job;
  }

  await prisma.allocationJob.update({
    where: { examId },
    data: {
      status: "RUNNING",
      startedAt: job.startedAt ?? new Date(),
      lastError: null,
    },
  });

  try {
    const phases = ["ACCESSIBILITY", "GENERAL"] as const;

    for (const phase of phases) {
      const requiresAccessibility = phase === "ACCESSIBILITY";
      // Skip phases already completed.
      const latestJob = await getAllocationJob(examId);
      if (
        latestJob?.currentPhase === "GENERAL" &&
        phase === "ACCESSIBILITY"
      ) {
        continue;
      }
      let cursor = latestJob?.currentPhase === phase
        ? latestJob.cursorId
        : null;
      while (true) {

const cursorApplication = cursor
  ? await prisma.application.findUnique({
      where: { id: cursor },
      select: { submittedAt: true },
    })
  : null;

if (cursor && !cursorApplication) {
  throw new Error("ALLOCATION_CURSOR_NOT_FOUND");
}

const applications = await prisma.application.findMany({
  where: {
    examId,
    status: "ACCEPTED",
    allocation: null,
    OR: requiresAccessibility
      ? [
          {
            preference: {
              is: { requiresAccessibility: true },
            },
          },
        ]
      : [
          {
            preference: {
              is: { requiresAccessibility: false },
            },
          },
          {
            preference: null,
          },
        ],
    ...(cursorApplication
      ? {
          AND: [
            {
              OR: [
                {
                  submittedAt: {
                    gt: cursorApplication.submittedAt,
                  },
                },
                {
                  submittedAt: cursorApplication.submittedAt,
                  id: { gt: cursor! },
                },
              ],
            },
          ],
        }
      : {}),
  },
  orderBy: [
    { submittedAt: "asc" },
    { id: "asc" },
  ],
  take: batchSize,
  select: { id: true },
});


        if (applications.length === 0) break;

        let allocated = 0;
        let failed = 0;
        for (const application of applications) {
          try {
            await allocateApplication(application.id);
            allocated++;
            // Mark any previous failure as resolved.
            await prisma.allocationFailure.updateMany({
              where: {
                jobId: job.id,
                applicationId: application.id,
                resolvedAt: null,
              },
              data: {
                resolvedAt: new Date(),
              },
            });

          } catch (error) {
            failed++;

            await recordAllocationFailure(
              job.id,
              application.id,
              error
            );

            console.error(
              `Allocation failed for ${application.id}:`,
              error
            );
          }
        }

        const lastApplicationId =
          applications[applications.length - 1].id;

        await prisma.allocationJob.update({
          where: { examId },
          data: {
            currentPhase: phase,
            cursorId: lastApplicationId,
            processedCount: { increment: applications.length },
            allocatedCount: { increment: allocated },
            failedCount: { increment: failed },
          },
        });

        cursor = lastApplicationId;
      }
      // Move to the next phase and reset the cursor.
      await prisma.allocationJob.update({
        where: { examId },
        data: {
          currentPhase: "GENERAL",
          cursorId: null,
        },
      });
    }
// Retry unresolved allocation failures, up to 3 attempts.
while (true) {
  const failures = await prisma.allocationFailure.findMany({
    where: {
      jobId: job.id,
      resolvedAt: null,
      attempts: { lt: 3 },
    },
    orderBy: [
      { createdAt: "asc" },
      { id: "asc" },
    ],
    take: 500,
    include: {
      application: {
        select: { id: true },
      },
    },
  });

  if (failures.length === 0) break;

  for (const failure of failures) {
    try {
      await allocateApplication(failure.application.id);

      await prisma.allocationFailure.update({
        where: { id: failure.id },
        data: { resolvedAt: new Date() },
      });

      await prisma.allocationJob.update({
        where: { examId },
        data: {
          allocatedCount: { increment: 1 },
        },
      });
    } catch (error) {
      await recordAllocationFailure(
        job.id,
        failure.application.id,
        error
      );
    }
  }
}
return await prisma.allocationJob.update({
      where: { examId },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });
  } catch (error) {
    await prisma.allocationJob.update({
      where: { examId },
      data: {
        status: "FAILED",
        lastError:
          error instanceof Error ? error.message : "Unknown allocation error",
      },
    });

    throw error;
  }
  } finally {
    try {
      await lockClient.query(
        "SELECT pg_advisory_unlock(hashtext($1))",
        [examId]
      );
    } finally {
      await lockClient.end();
    }
  }

};

export const createAllocationJob = async (examId: string) => {
  const exam = await prisma.exam.findUnique({
    where: { id: examId },
  });

  if (!exam) {
    throw new Error("EXAM_NOT_FOUND");
  }

  const existingJob = await prisma.allocationJob.findUnique({
    where: { examId },
  });

  if (existingJob) {
    return existingJob;
  }

  return prisma.allocationJob.create({
    data: {
      examId,
      status: "PENDING",
      currentPhase: "ACCESSIBILITY",
    },
  });
};

export const getAllocationJob = async (examId: string) => {
  return prisma.allocationJob.findUnique({
    where: { examId },
  });
};

export const recordAllocationFailure = async (
  jobId: string,
  applicationId: string,
  error: unknown
) => {
  const errorMessage =
    error instanceof Error ? error.message : "Unknown allocation error";

  return prisma.allocationFailure.upsert({
    where: {
      jobId_applicationId: {
        jobId,
        applicationId,
      },
    },
    create: {
      jobId,
      applicationId,
      lastError: errorMessage,
      attempts: 1,
    },
    update: {
      attempts: { increment: 1 },
      lastError: errorMessage,
      resolvedAt: null,
    },
  });
};

export const acquireAllocationLock = async (examId: string) => {
  const result = await prisma.$queryRaw<Array<{ locked: boolean }>>`
    SELECT pg_try_advisory_lock(
      hashtext(${examId})
    ) AS locked
  `;

  return result[0]?.locked ?? false;
};

export const releaseAllocationLock = async (examId: string) => {
  await prisma.$queryRaw`
    SELECT pg_advisory_unlock(
      hashtext(${examId})
    )
  `;
};