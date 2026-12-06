import { Router } from "express";
import { z } from "zod";

import {
  createCentre,
  configureExamCentre,
  saveApplicationPreference,
  getExamCentres,
  allocateExamBatch,
  cancelExamCentre,
} from "../service/allocation.service";

const router = Router();

const centreSchema = z.object({
  name: z.string().min(3),
  code: z.string().min(2),
  city: z.string().min(2),
  address: z.string().min(5),
  hasAccessibilityFacilities: z.boolean().optional(),
});

const examCentreSchema = z.object({
  examId: z.string().uuid(),
  centreId: z.string().uuid(),
  capacity: z.number().int().positive(),
  accessibleSeatCapacity: z.number().int().min(0),
});

const preferenceSchema = z.object({
  applicationId: z.string().uuid(),
  preferredCity: z.string().optional(),
  preferredCentreId: z.string().uuid().optional(),
  requiresAccessibility: z.boolean(),
});

// Register an examination centre
router.post("/centres", async (req, res) => {
  const validation = centreSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  try {
    const centre = await createCentre(validation.data);

    return res.status(201).json({
      success: true,
      message: "Centre created successfully",
      data: centre,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to create centre",
    });
  }
});

// Configure a centre for an examination
router.post("/exam-centres", async (req, res) => {
  const validation = examCentreSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  try {
    const examCentre = await configureExamCentre(validation.data);

    return res.status(201).json({
      success: true,
      message: "Examination centre configured successfully",
      data: examCentre,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "UNKNOWN_ERROR";

    const clientErrors = [
      "INVALID_CAPACITY",
      "INVALID_ACCESSIBLE_CAPACITY",
      "CENTRE_NOT_AVAILABLE",
      "CENTRE_NOT_ACCESSIBLE",
    ];

    if (clientErrors.includes(message)) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to configure examination centre",
    });
  }
});
router.post(
  "/exams/:examId/centres/:centreId/cancel",
  async (req, res) => {
    try {
      const { examId, centreId } = req.params;

      const result = await cancelExamCentre(examId, centreId);

      res.status(200).json({
        success: true,
        message: "Examination centre cancelled and reallocation attempted",
        data: result,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Internal server error";

      res.status(message === "EXAM_CENTRE_NOT_FOUND" ? 404 : 500).json({
        success: false,
        message,
      });
    }
  }
);
// Save candidate centre preferences
router.post("/preferences", async (req, res) => {
  const validation = preferenceSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  try {
    const preference = await saveApplicationPreference(
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Application preference saved successfully",
      data: preference,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "UNKNOWN_ERROR";

    if (
      message === "APPLICATION_NOT_FOUND" ||
      message === "PREFERRED_CENTRE_NOT_AVAILABLE"
    ) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to save application preference",
    });
  }
});

// List centres configured for an examination
router.get("/exams/:examId/centres", async (req, res) => {
  try {
    const centres = await getExamCentres(req.params.examId);

    return res.status(200).json({
      success: true,
      data: centres,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch examination centres",
    });
  }
});
// Start or resume examination seat allocation
router.post("/exams/:examId/allocate", async (req, res) => {
  const validation = z.string().uuid().safeParse(req.params.examId);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      message: "INVALID_EXAM_ID",
    });
  }

  try {
    const job = await allocateExamBatch(validation.data);

    return res.status(200).json({
      success: true,
      message: "Allocation completed successfully",
      data: job,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "UNKNOWN_ERROR";

    if (message === "Allocation is already running for this exam") {
      return res.status(409).json({
        success: false,
        message,
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Allocation failed",
    });
  }
});
export default router;
