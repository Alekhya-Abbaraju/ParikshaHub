
import prisma from "../config/database";
import { AdmitCardStatus } from "@prisma/client";
import { createAdmitCard } from "./admitCard.service";

export const updateCandidatePhotoAndRegenerateCards = async (
  candidateId: string,
  photoUrl: string
) => {
  const candidate = await prisma.candidate.findUnique({
    where: { id: candidateId },
    include: {
      applications: {
        include: {
          admitCards: {
            orderBy: { version: "desc" },
            take: 1,
          },
        },
      },
    },
  });

  if (!candidate) {
    throw new Error("CANDIDATE_NOT_FOUND");
  }

  const eligibleApplications = candidate.applications.filter(
    (application) =>
      application.admitCards.length > 0 &&
      application.admitCards[0].status !== AdmitCardStatus.INVALIDATED
  );

  const updated = await prisma.$transaction(async (tx) => {
    await tx.candidate.update({
      where: { id: candidateId },
      data: { photoUrl },
    });

    for (const application of eligibleApplications) {
      await tx.admitCard.updateMany({
        where: {
          applicationId: application.id,
          status: {
            not: AdmitCardStatus.INVALIDATED,
          },
        },
        data: {
          status: AdmitCardStatus.INVALIDATED,
        },
      });
    }

    return eligibleApplications.map((application) => application.id);
  });

  const regeneratedCards = [];

  for (const applicationId of updated) {
    regeneratedCards.push(await createAdmitCard(applicationId));
  }

  return {
    candidateId,
    photoUrl,
    regeneratedCards,
  };
};
