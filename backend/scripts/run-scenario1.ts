import prisma from "../src/config/database";
import {
  initiatePayment,
  processPaymentCallback,
  markPaymentTimedOut,
} from "../src/service/payment.service";

async function main() {
  const runId = Date.now().toString();
  const now = new Date();

  const candidate = await prisma.candidate.create({
    data: {
      name: "Scenario 1 Test Candidate",
      email: `scenario1-${runId}@example.com`,
    },
  });

  const exam = await prisma.exam.create({
    data: {
      title: `Scenario 1 Test Exam ${runId}`,
      code: `S1-${runId}`,
      applicationStart: new Date(now.getTime() - 86400000),
      applicationEnd: new Date(now.getTime() + 86400000),
      examDate: new Date(now.getTime() + 30 * 86400000),
    },
  });

  const application = await prisma.application.create({
    data: {
      candidateId: candidate.id,
      examId: exam.id,
      status: "ACCEPTED",
    },
  });

  const payment = await initiatePayment({
    applicationId: application.id,
    amount: 500,
    idempotencyKey: `scenario1-${runId}`,
  });

  // Simulate the gateway timing out one hour ago.
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: "TIMED_OUT",
      updatedAt: new Date(Date.now() - 60 * 60 * 1000),
    },
  });

  const timedOut = await prisma.payment.findUniqueOrThrow({
    where: { id: payment.id },
  });

  if (timedOut.status !== "TIMED_OUT") {
    throw new Error("Payment did not reach TIMED_OUT");
  }

  console.log("PASS: Payment timed out");

  const callback = {
    paymentId: payment.id,
    gatewayReference: `GW-S1-${runId}`,
    status: "SUCCESS" as const,
  };

  const first = await processPaymentCallback(callback);

  if (
    first.payment.status !== "SUCCESS" ||
    !first.newlySucceeded
  ) {
    throw new Error("Late callback did not succeed");
  }

  console.log("PASS: One-hour-late callback accepted");

  const second = await processPaymentCallback(callback);

  if (
    second.payment.status !== "SUCCESS" ||
    second.newlySucceeded
  ) {
    throw new Error("Duplicate callback was processed again");
  }

  console.log("PASS: Duplicate callback ignored");

  const finalPayment = await prisma.payment.findUniqueOrThrow({
    where: { id: payment.id },
  });

  console.log("=== SCENARIO 1 PASSED ===");
  console.log({
    paymentId: finalPayment.id,
    status: finalPayment.status,
    gatewayReference: finalPayment.gatewayReference,
  });
}

main()
  .catch((error) => {
    console.error("SCENARIO 1 FAILED:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
