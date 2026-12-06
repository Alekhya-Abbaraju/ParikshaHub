
import { Router } from "express";
import {
  createAdmitCard,
  getAdmitCard,
} from "../service/admitCard.service";

const router = Router();

/**
 * @swagger
 * /api/admit-cards/{applicationId}:
 *   post:
 *     summary: Create an admit card for an accepted application
 *     tags: [Admit Cards]
 */
router.post("/:applicationId", async (req, res) => {
  try {
    const admitCard = await createAdmitCard(req.params.applicationId);

    return res.status(201).json({
      success: true,
      message: "Admit card creation requested",
      data: admitCard,
    });
  } catch (error: any) {
    if (error.message === "APPLICATION_NOT_FOUND") {
      return res.status(404).json({ success: false, message: error.message });
    }

    if (error.message === "APPLICATION_NOT_ACCEPTED") {
      return res.status(409).json({ success: false, message: error.message });
    }

    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
});

/**
 * @swagger
 * /api/admit-cards/{applicationId}:
 *   get:
 *     summary: Get an admit card by application ID
 *     tags: [Admit Cards]
 */
router.get("/:applicationId", async (req, res) => {
  try {
    const admitCard = await getAdmitCard(req.params.applicationId);

    return res.status(200).json({
      success: true,
      data: admitCard,
    });
  } catch (error: any) {
    if (error.message === "ADMIT_CARD_NOT_FOUND") {
      return res.status(404).json({ success: false, message: error.message });
    }

    console.error(error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
});

export default router;
