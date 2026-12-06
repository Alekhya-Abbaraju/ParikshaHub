
import { Router } from "express";
import { z } from "zod";
import {
  createCandidate,
  getAllCandidates,
  getCandidateById,
} from "../service/candidate.service";
import uploadCandidatePhoto from "../middleware/uploadCandidatePhoto";
import { updateCandidatePhotoAndRegenerateCards } from "../service/candidatePhoto.service";
const router = Router();

// Request validation schema
const candidateSchema = z.object({
  name: z.string().min(2, "Name must contain at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
});

// Register a candidate
router.post("/", async (req, res) => {
  const validation = candidateSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  try {
    const candidate = await createCandidate(validation.data);

    return res.status(201).json({
      success: true,
      message: "Candidate registered successfully",
      data: candidate,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Unable to register candidate",
    });
  }
});

// Get all candidates
router.get("/", async (_req, res) => {
  try {
    const candidates = await getAllCandidates();

    return res.status(200).json({
      success: true,
      data: candidates,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch candidates",
    });
  }
});

// Get candidate by ID
router.get("/:id", async (req, res) => {
  try {
    const candidate = await getCandidateById(req.params.id);
    if (!candidate) {
      return res.status(404).json({
        success: false,
        message: "Candidate not found",
      });
    }
    return res.status(200).json({
      success: true,
      data: candidate,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch candidate",
    });
  }
});

router.patch(
  "/:id/photo",
  uploadCandidatePhoto.single("photo"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Photo is required",
        });
      }

      const photoUrl = `/files/candidate-photos/${req.file.filename}`;

      const candidateId = req.params.id as string;

      const result = await updateCandidatePhotoAndRegenerateCards(
        candidateId,
        photoUrl
      );
      return res.status(200).json({
        success: true,
        message: "Candidate photo updated and admit-card regeneration requested",
        data: result,
      });
    } catch (error: any) {
      if (error.message === "CANDIDATE_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Candidate not found",
        });
      }

      console.error(error);

      return res.status(500).json({
        success: false,
        message: "Unable to update candidate photo",
      });
    }
  }
);


export default router;
