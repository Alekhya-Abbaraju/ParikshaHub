
import { Router } from "express";
import { z } from "zod";
import {
  startHubBatch,
  uploadHubBatchChunk,
  completeHubBatch,
} from "../service/hubBatch.service";

const router = Router();

const startSchema = z.object({
  hubId: z.string().min(1),
  batchHash: z.string().min(1),
  totalChunks: z.number().int().positive(),
});

const chunkSchema = z.object({
  chunkIndex: z.number().int().nonnegative(),
  records: z.array(
    z.object({
      candidateId: z.string().uuid(),
      examId: z.string().uuid(),
    })
  ).min(1),
});

// Start or resume a hub batch
router.post("/", async (req, res) => {
  const parsed = startSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const result = await startHubBatch(parsed.data);

    return res.status(result.duplicate ? 200 : 201).json({
      success: true,
      message: result.duplicate
        ? "Existing batch found. Resume upload."
        : "Batch created successfully",
      data: result,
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
        message: "Batch already exists. Retry using its batch hash.",
      });
    }

    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to start batch",
    });
  }
});

// Upload or retry a chunk
router.post("/:id/chunks", async (req, res) => {
  const parsed = chunkSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      success: false,
      errors: parsed.error.issues,
    });
  }

  try {
    const result = await uploadHubBatchChunk(
      req.params.id,
      parsed.data.chunkIndex,
      parsed.data.records
    );

    return res.status(200).json({
      success: true,
      message: "Chunk received",
      data: result,
    });
  } catch (error) {
    const messages: Record<string, number> = {
      BATCH_NOT_FOUND: 404,
      BATCH_ALREADY_COMPLETED: 409,
      INVALID_CHUNK_INDEX: 400,
      INVALID_CHUNK_RECORDS: 400,
    };

    const message = error instanceof Error ? error.message : "";

    if (messages[message]) {
      return res.status(messages[message]).json({
        success: false,
        message,
      });
    }

    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Unable to upload chunk",
    });
  }
});

// Finalise batch exactly once
router.post("/:id/complete", async (req, res) => {
  try {
    const result = await completeHubBatch(req.params.id);

    return res.status(200).json({
      success: true,
      message: "Batch processing completed",
      data: result,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    const status =
      message === "BATCH_NOT_FOUND" ? 404 :
      message === "BATCH_INCOMPLETE" ? 409 :
      400;

    return res.status(status).json({
      success: false,
      message: message || "Unable to complete batch",
    });
  }
});

export default router;
