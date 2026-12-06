
import { Router } from "express";
import {
  createAnswerKey,
  uploadAnswerSheet,
  createNormalizationVersion,
  rescoreExam,
  getCandidateResultHistory,
  publishResultRevision,
} from "../service/scoring.service";
import uploadAnswerSheetImage from "../middleware/uploadAnswerSheet";

const router = Router();

router.post("/answer-keys", async (req, res) => {
  try {
    const { examId, questions, reason } = req.body;
    const result = await createAnswerKey(examId, questions, reason);
    res.status(201).json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});


router.post(
  "/answer-sheets",
  uploadAnswerSheetImage.single("image"),
  async (req, res) => {
    try {
      const answers =
        typeof req.body.answers === "string"
          ? JSON.parse(req.body.answers)
          : req.body.answers;

      const imageUrl = req.file
        ? `/files/answer-sheets/${req.file.filename}`
        : req.body.imageUrl;

      const result = await uploadAnswerSheet({
        applicationId: req.body.applicationId,
        examId: req.body.examId,
        shiftCode: req.body.shiftCode,
        answers,
        imageUrl,
      });

      res.status(201).json({
        success: true,
        data: result,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }
);

router.post("/normalizations", async (req, res) => {
  try {
    const result = await createNormalizationVersion(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/exams/:examId/rescore", async (req, res) => {
  try {
    const { answerKeyVersionId, normalizationVersionId, reason } = req.body;
    const result = await rescoreExam(
      req.params.examId as string,
      answerKeyVersionId,
      normalizationVersionId,
      reason
    );
    res.status(200).json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.post("/exams/:examId/revisions/:revisionId/publish", async (req, res) => {
  try {
    const result = await publishResultRevision(
      req.params.examId as string,
      req.params.revisionId as string
    );
    res.status(200).json({ success: true, data: result });
  } catch (error: any) {
    res.status(400).json({ success: false, message: error.message });
  }
});

router.get("/answer-sheets/:applicationId/results", async (req, res) => {
  try {
    const result = await getCandidateResultHistory(
      req.params.applicationId as string
    );
    res.json({ success: true, data: result });
  } catch (error: any) {
    res.status(404).json({ success: false, message: error.message });
  }
});

export default router;
