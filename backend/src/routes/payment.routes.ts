import { Router } from "express";
import { z } from "zod";
import {
  initiatePayment,
  getPaymentById,
  getPaymentsByApplicationId,
  processPaymentCallback,
  markPaymentTimedOut,
} from "../service/payment.service";
import { publishPaymentCompleted } from "../events/payment.publisher";
const router = Router();

const paymentSchema = z.object({
  applicationId: z.string().uuid(),
  amount: z.number().positive(),
  idempotencyKey: z.string().min(10),
});

// Initiate payment
router.post("/", async (req, res) => {
  const validation = paymentSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  try {
    const payment = await initiatePayment(validation.data);

    return res.status(201).json({
      success: true,
      message: "Payment initiated successfully",
      data: payment,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "APPLICATION_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to initiate payment",
    });
  }
});
// Payment gateway callback
router.post("/callback", async (req, res) => {
  const callbackSchema = z.object({
    paymentId: z.string().uuid(),
    gatewayReference: z.string().min(1),
    status: z.enum(["SUCCESS", "FAILED"]),
  });

  const validation = callbackSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  try {
    const result = await processPaymentCallback(validation.data);

    if (result.newlySucceeded) {
      await publishPaymentCompleted(result.payment);
    }
    return res.status(200).json({
      success: true,
      message: "Payment callback processed",
      data: result.payment,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "PAYMENT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to process payment callback",
    });
  }
});
router.post("/:id/timeout", async (req, res) => {
  try {
    const payment = await markPaymentTimedOut(req.params.id as string);

    return res.status(200).json({
      success: true,
      message: "Payment timeout processed",
      data: payment,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "PAYMENT_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to process payment timeout",
    });
  }
});
// Get payments by application ID
router.get("/application/:applicationId", async (req, res) => {
  const validation = z.string().uuid().safeParse(req.params.applicationId);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid application ID",
    });
  }

  try {
    const payments = await getPaymentsByApplicationId(validation.data);

    return res.status(200).json({
      success: true,
      data: payments,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch application payments",
    });
  }
});
// Get payment by ID
router.get("/:id", async (req, res) => {
  try {
    const payment = await getPaymentById(req.params.id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch payment",
    });
  }
});

export default router;