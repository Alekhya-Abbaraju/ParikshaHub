
import prisma from "../src/config/database";

const EXAM_ID = "527ea204-a63b-4724-ad16-85448afa0f9c";
const OLD_CENTRE_ID = "f8043eee-7d4d-4a4f-a7f8-724ba148bd53";
const NEW_CENTRE_ID = "6081608b-b516-4448-8032-c29ec1fd2ce3";
const EXPECTED_CANDIDATES = 900;

function check(name: string, passed: boolean, details: string) {
  console.log(`${passed ? "PASS" : "FAIL"} - ${name}: ${details}`);
  if (!passed) {
    throw new Error(`Invariant failed: ${name}`);
  }
}

async function main() {
  console.log("\nScenario 3: Centre Cancellation Verification\n");

  const oldCentre = await prisma.examCentre.findUnique({
    where: {
      examId_centreId: {
        examId: EXAM_ID,
        centreId: OLD_CENTRE_ID,
      },
    },
  });

  const newCentre = await prisma.examCentre.findUnique({
    where: {
      examId_centreId: {
        examId: EXAM_ID,
        centreId: NEW_CENTRE_ID,
      },
    },
  });

  if (!oldCentre || !newCentre) {
    throw new Error("Scenario 3 centres not found");
  }

  check(
    "Cancelled centre released",
    !oldCentre.isAvailable && oldCentre.allocatedCount === 0,
    `available=${oldCentre.isAvailable}, allocated=${oldCentre.allocatedCount}`
  );

  check(
    "Replacement centre capacity counters",
    newCentre.isAvailable &&
      newCentre.allocatedCount === EXPECTED_CANDIDATES &&
      newCentre.accessibleAllocatedCount === 50 &&
      newCentre.allocatedCount <= newCentre.capacity,
    `allocated=${newCentre.allocatedCount}, accessible=${newCentre.accessibleAllocatedCount}, capacity=${newCentre.capacity}`
  );

  const applications = await prisma.application.findMany({
    where: {
      examId: EXAM_ID,
      candidate: {
        email: { startsWith: "s3candidate" },
      },
      status: "ACCEPTED",
    },
    select: { id: true },
  });

  check(
    "Expected candidate count",
    applications.length === EXPECTED_CANDIDATES,
    `found=${applications.length}, expected=${EXPECTED_CANDIDATES}`
  );

  const applicationIds = applications.map((a) => a.id);

  const allocations = await prisma.examAllocation.findMany({
    where: {
      applicationId: { in: applicationIds },
      status: "ALLOCATED",
    },
    select: {
      applicationId: true,
      examCentreId: true,
      seatNumber: true,
    },
  });

  const uniqueApplications = new Set(
    allocations.map((a) => a.applicationId)
  );
  const uniqueSeats = new Set(
    allocations
      .filter((a) => a.examCentreId === newCentre.id)
      .map((a) => a.seatNumber)
  );

  check(
    "All candidates allocated at replacement centre",
    allocations.length === EXPECTED_CANDIDATES &&
      allocations.every((a) => a.examCentreId === newCentre.id),
    `allocations=${allocations.length}, replacementCentre=${newCentre.id}`
  );

  check(
    "Unique candidate allocations and seats",
    uniqueApplications.size === EXPECTED_CANDIDATES &&
      uniqueSeats.size === EXPECTED_CANDIDATES,
    `uniqueApplications=${uniqueApplications.size}, uniqueSeats=${uniqueSeats.size}`
  );

  const cards = await prisma.admitCard.findMany({
    where: {
      applicationId: { in: applicationIds },
    },
    select: {
      applicationId: true,
      version: true,
      status: true,
    },
  });

  const oldCards = cards.filter(
    (c) => c.version === 1 && c.status === "INVALIDATED"
  );
  const newCards = cards.filter(
    (c) => c.version === 2 && c.status === "GENERATED"
  );

  check(
    "Old admit cards invalidated",
    oldCards.length === EXPECTED_CANDIDATES,
    `invalidated=${oldCards.length}`
  );

  check(
    "New admit cards generated",
    newCards.length === EXPECTED_CANDIDATES,
    `generated=${newCards.length}`
  );

  const notifications = await prisma.notificationLog.findMany({
    where: {
      applicationId: { in: applicationIds },
      eventType: "CENTRE_CANCELLED_REALLOCATION",
    },
    select: {
      applicationId: true,
      eventId: true,
      status: true,
    },
  });

  const uniqueNotificationCandidates = new Set(
    notifications.map((n) => n.applicationId)
  );
  const uniqueEventIds = new Set(
    notifications.map((n) => n.eventId)
  );

  check(
    "Exactly one processed notification event per candidate",
    notifications.length === EXPECTED_CANDIDATES &&
      notifications.every((n) => n.status === "PROCESSED") &&
      uniqueNotificationCandidates.size === EXPECTED_CANDIDATES &&
      uniqueEventIds.size === EXPECTED_CANDIDATES,
    `records=${notifications.length}, candidates=${uniqueNotificationCandidates.size}, uniqueEvents=${uniqueEventIds.size}`
  );

  console.log("\nAll Scenario 3 database verification checks passed.");
}

main()
  .catch((error) => {
    console.error("\nScenario 3 verification failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
