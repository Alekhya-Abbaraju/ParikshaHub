import prisma from "../config/database";
import { PaymentStatus } from "@prisma/client";

interface InitiatePaymentInput {
  applicationId: string;
  amount: number;
  idempotencyKey: string;
}

export const initiatePayment = async (input: InitiatePaymentInput) => {
  const existingPayment = await prisma.payment.findUnique({
    where: {
      idempotencyKey: input.idempotencyKey,
    },
  });

  if (existingPayment) {
    return existingPayment;
  }

  const application = await prisma.application.findUnique({
    where: {
      id: input.applicationId,
    },
  });

  if (!application) {
    throw new Error("APPLICATION_NOT_FOUND");
  }

  try {
    return await prisma.payment.create({
      data: {
        applicationId: input.applicationId,
        amount: input.amount,
        idempotencyKey: input.idempotencyKey,
        status: PaymentStatus.PENDING,
      },
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      const payment = await prisma.payment.findUnique({
        where: {
          idempotencyKey: input.idempotencyKey,
        },
      });

      if (payment) {
        return payment;
      }
    }

    throw error;
  }
};

export const getPaymentById = async (id: string) => {
  return await prisma.payment.findUnique({
    where: { id },
  });
};
export const getPaymentsByApplicationId = async (
  applicationId: string
) => {
  return await prisma.payment.findMany({
    where: { applicationId },
    orderBy: { createdAt: "desc" },
  });
};
interface PaymentCallbackInput {
  paymentId: string;
  gatewayReference: string;
  status: "SUCCESS" | "FAILED";
}

export const processPaymentCallback = async (
  input: PaymentCallbackInput
) => {
  return await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { id: input.paymentId },
    });

    if (!payment) {
      throw new Error("PAYMENT_NOT_FOUND");
    }

    if (
      payment.status !== PaymentStatus.PENDING &&
      payment.status !== PaymentStatus.TIMED_OUT
    ) {
      return {
        payment,
        newlySucceeded: false,
      };
    }

    const result = await tx.payment.updateMany({
      where: {
        id: input.paymentId,
        status: {
          in: [PaymentStatus.PENDING, PaymentStatus.TIMED_OUT],
        },
      },
      data: {
        status: input.status,
        gatewayReference: input.gatewayReference,
      },
    });

    const updatedPayment = await tx.payment.findUniqueOrThrow({
      where: { id: input.paymentId },
    });

    return {
      payment: updatedPayment,
      newlySucceeded:
        result.count === 1 && input.status === PaymentStatus.SUCCESS,
    };
  });
};

export const markPaymentTimedOut = async (paymentId: string) => {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
  });

  if (!payment) {
    throw new Error("PAYMENT_NOT_FOUND");
  }

  if (payment.status !== PaymentStatus.PENDING) {
    return payment;
  }

  await prisma.payment.updateMany({
    where: {
      id: paymentId,
      status: PaymentStatus.PENDING,
    },
    data: {
      status: PaymentStatus.TIMED_OUT,
    },
  });

  return await prisma.payment.findUniqueOrThrow({
    where: { id: paymentId },
  });
};
