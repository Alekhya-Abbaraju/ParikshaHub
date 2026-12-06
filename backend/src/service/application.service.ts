
import prisma from "../config/database";

interface CreateApplicationInput {
  candidateId: string;
  examId: string;
}

export const createApplication = async (input: CreateApplicationInput) => {
  const candidate = await prisma.candidate.findUnique({
    where: { id: input.candidateId },
  });

  if (!candidate) {
    throw new Error("CANDIDATE_NOT_FOUND");
  }

  const exam = await prisma.exam.findUnique({
    where: { id: input.examId },
  });

  if (!exam) {
    throw new Error("EXAM_NOT_FOUND");
  }

  if (exam.status !== "PUBLISHED") {
    throw new Error("EXAM_NOT_AVAILABLE");
  }

  const now = new Date();

  if (now < exam.applicationStart || now > exam.applicationEnd) {
    throw new Error("APPLICATION_WINDOW_CLOSED");
  }

  return await prisma.application.create({
    data: {
      candidateId: input.candidateId,
      examId: input.examId,
    },
  });
};

export const getAllApplications = async () => {
  return await prisma.application.findMany({
    include: {
      candidate: true,
      exam: true,
    },
    orderBy: {
      submittedAt: "desc",
    },
  });
};

export const getApplicationById = async (id: string) => {
  return await prisma.application.findUnique({
    where: { id },
    include: {
      candidate: true,
      exam: true,
    },
  });
};

export const getApplicationsByCandidate = async (candidateId: string) => {
  return await prisma.application.findMany({
    where: { candidateId },
    include: {
      exam: true,
    },
    orderBy: {
      submittedAt: "desc",
    },
  });
};
