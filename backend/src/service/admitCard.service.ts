
import prisma from "../config/database";
import { AdmitCardStatus, ApplicationStatus } from "@prisma/client";
import { publishAdmitCardGeneration } from "../events/admitCard.publisher";

export const createAdmitCard = async (applicationId: string) => {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      admitCards: {
        orderBy: { version: "desc" },
        take: 1,
      },
      exam: true,
      candidate: true,
    },
  });

  if (!application) {
    throw new Error("APPLICATION_NOT_FOUND");
  }

  if (application.status !== ApplicationStatus.ACCEPTED) {
    throw new Error("APPLICATION_NOT_ACCEPTED");
  }

  const latestCard = application.admitCards[0];

  // Reuse the existing active card if one exists.
  if (latestCard) {
    if (latestCard.status === AdmitCardStatus.PENDING ||
        latestCard.status === AdmitCardStatus.FAILED) {

      const card = await prisma.admitCard.update({
        where: { id: latestCard.id },
        data: { status: AdmitCardStatus.PENDING },
      });

      await publishAdmitCardGeneration(card);
      return card;
    }

    if (
      latestCard.status === AdmitCardStatus.GENERATING ||
      latestCard.status === AdmitCardStatus.GENERATED
    ) {
      return latestCard;
    }
  }

  // Create a new version when there is no card or
  // the previous card has been invalidated.
  const version = latestCard ? latestCard.version + 1 : 1;

  const rollNumber = `PH-${application.exam.code}-${
    application.id.replace(/-/g, "").slice(0, 8).toUpperCase()
  }-V${version}`;

  const admitCard = await prisma.admitCard.create({
    data: {
      applicationId,
      rollNumber,
      version,
      status: AdmitCardStatus.PENDING,
    },
  });

  await publishAdmitCardGeneration(admitCard);

  return admitCard;
};

export const getAdmitCard = async (applicationId: string) => {
  const admitCard = await prisma.admitCard.findFirst({
    where: {
      applicationId,
      status: { not: AdmitCardStatus.INVALIDATED },
    },
    orderBy: { version: "desc" },
    include: {
      application: {
        include: {
          candidate: true,
          exam: true,
        },
      },
    },
  });

  if (!admitCard) {
    throw new Error("ADMIT_CARD_NOT_FOUND");
  }

  return admitCard;
};
