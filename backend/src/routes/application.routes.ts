
import { Router } from "express";
import { z } from "zod";
import {
  createApplication,
  getAllApplications,
  getApplicationById,
  getApplicationsByCandidate,
} from "../service/application.service";

const router = Router();

const applicationSchema = z.object({
  candidateId: z.string().uuid(),
  examId: z.string().uuid(),
});

// Submit application
router.post("/", async (req, res) => {
  const validation = applicationSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  try {
    const application = await createApplication(validation.data);

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully",
      data: application,
    });
  } catch (error) {
    if (error instanceof Error) {
      const errors: Record<string, { status: number; message: string }> = {
        CANDIDATE_NOT_FOUND: {
          status: 404,
          message: "Candidate not found",
        },
        EXAM_NOT_FOUND: {
          status: 404,
          message: "Exam not found",
        },
        EXAM_NOT_AVAILABLE: {
          status: 400,
          message: "Exam is not published",
        },
        APPLICATION_WINDOW_CLOSED: {
          status: 400,
          message: "Application window is not open",
        },
      };

      const knownError = errors[error.message];

      if (knownError) {
        return res.status(knownError.status).json({
          success: false,
          message: knownError.message,
        });
      }

      if (error.message === "P2002") {
        return res.status(409).json({
          success: false,
          message: "Candidate has already applied for this exam",
        });
      }
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Candidate has already applied for this exam",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit application",
    });
  }
});

// Get all applications
router.get("/", async (_req, res) => {
  try {
    const applications = await getAllApplications();

    return res.status(200).json({
      success: true,
      data: applications,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch applications",
    });
  }
});

// Get application by ID
router.get("/:id", async (req, res) => {
  try {
    const application = await getApplicationById(req.params.id);

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: application,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch application",
    });
  }
});

// Get applications by candidate
router.get("/candidate/:candidateId", async (req, res) => {
  try {
    const applications = await getApplicationsByCandidate(
      req.params.candidateId
    );

    return res.status(200).json({
      success: true,
      data: applications,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch candidate applications",
    });
  }
});

export default router;
