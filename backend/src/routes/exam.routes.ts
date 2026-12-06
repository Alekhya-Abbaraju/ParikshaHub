
import { Router } from "express";
import { z } from "zod";

import {
  createExam,
  getAllExams,
  getExamById,
  updateExamStatus,
} from "../service/exam.service";

const router = Router();

const examSchema = z.object({
  title: z.string().min(3),
  code: z.string().min(2),
  description: z.string().optional(),
  applicationStart: z.string().datetime(),
  applicationEnd: z.string().datetime(),
  examDate: z.string().datetime(),
});

const statusSchema = z.object({
  status: z.enum([
    "DRAFT",
    "PUBLISHED",
    "APPLICATION_CLOSED",
    "COMPLETED",
  ]),
});

// Create exam
router.post("/", async (req, res) => {
  const validation = examSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  try {
    const exam = await createExam(validation.data);

    return res.status(201).json({
      success: true,
      message: "Exam created successfully",
      data: exam,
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
        message: "Exam code already exists",
      });
    }

    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to create exam",
    });
  }
});

// Get all exams
router.get("/", async (_req, res) => {
  try {
    const exams = await getAllExams();

    return res.status(200).json({
      success: true,
      data: exams,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch exams",
    });
  }
});

// Get exam by ID
router.get("/:id", async (req, res) => {
  try {
    const exam = await getExamById(req.params.id);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: exam,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch exam",
    });
  }
});

// Update exam status
router.patch("/:id/status", async (req, res) => {
  const validation = statusSchema.safeParse(req.body);

  if (!validation.success) {
    return res.status(400).json({
      success: false,
      errors: validation.error.issues,
    });
  }

  try {
    const exam = await updateExamStatus(
      req.params.id,
      validation.data.status
    );

    return res.status(200).json({
      success: true,
      message: "Exam status updated successfully",
      data: exam,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      return res.status(404).json({
        success: false,
        message: "Exam not found",
      });
    }

    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to update exam status",
    });
  }
});

export default router;
