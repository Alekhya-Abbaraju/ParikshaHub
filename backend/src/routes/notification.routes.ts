
import { Router } from "express";
import prisma from "../config/database";

const router = Router();

// Get notifications belonging to a candidate's applications
router.get("/candidate/:candidateId", async (req, res) => {
  try {
    const { candidateId } = req.params;

    const applications = await prisma.application.findMany({
      where: { candidateId },
      select: { id: true },
    });

    const applicationIds = applications.map(
      (application) => application.id
    );

    if (applicationIds.length === 0) {
      return res.status(200).json({
        success: true,
        data: [],
      });
    }

    const notifications = await prisma.notificationLog.findMany({
      where: {
        applicationId: { in: applicationIds },
      },
      orderBy: {
        processedAt: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    console.error("Failed to fetch notifications:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch notifications",
    });
  }
});

export default router;
