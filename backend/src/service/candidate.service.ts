import prisma from "../config/database";
import { updateCandidatePhotoAndRegenerateCards } from "./candidatePhoto.service";

interface CreateCandidateInput {
  name: string;
  email: string;
}

export const createCandidate = async (
  input: CreateCandidateInput
) => {
  return await prisma.candidate.create({
    data: {
      name: input.name,
      email: input.email,
    },
  });
};


export const getAllCandidates = async () => {
  return await prisma.candidate.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });
};

export const getCandidateById = async (id: string) => {
  return await prisma.candidate.findUnique({
    where: {
      id,
    },
  });
};
