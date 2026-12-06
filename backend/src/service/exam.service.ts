
import prisma from "../config/database";
import redis from "../config/redis";

interface CreateExamInput {
  title: string;
  code: string;
  description?: string;
  applicationStart: string;
  applicationEnd: string;
  examDate: string;
}

const EXAMS_CACHE_KEY = "exams:all";
const CACHE_TTL_SECONDS = 60;

// Invalidate cached examinations after changes.
const invalidateExamsCache = async () => {
  try {
    await redis.del(EXAMS_CACHE_KEY);
  } catch (error) {
    console.error("Redis cache invalidation failed:", error);
  }
};

export const createExam = async (input: CreateExamInput) => {
  const exam = await prisma.exam.create({
    data: {
      ...input,
      applicationStart: new Date(input.applicationStart),
      applicationEnd: new Date(input.applicationEnd),
      examDate: new Date(input.examDate),
    },
  });

  await invalidateExamsCache();

  return exam;
};

export const getAllExams = async () => {
  // Try Redis first.
  try {
    const cachedExams = await redis.get(EXAMS_CACHE_KEY);

    if (cachedExams) {
      console.log("Examinations served from Redis cache");
      return JSON.parse(cachedExams);
    }
  } catch (error) {
    console.error("Redis cache read failed:", error);
  }

  // Cache miss or Redis failure: fetch from PostgreSQL.
  const exams = await prisma.exam.findMany({
    orderBy: {
      createdAt: "desc",
    },
  });

  // Store the result in Redis for 60 seconds.
  try {
    await redis.set(
      EXAMS_CACHE_KEY,
      JSON.stringify(exams),
      "EX",
      CACHE_TTL_SECONDS
    );
    console.log("Examinations cached in Redis");
  } catch (error) {
    console.error("Redis cache write failed:", error);
  }

  return exams;
};

export const getExamById = async (id: string) => {
  return await prisma.exam.findUnique({
    where: { id },
  });
};

export const updateExamStatus = async (
  id: string,
  status: "DRAFT" | "PUBLISHED" | "APPLICATION_CLOSED" | "COMPLETED"
) => {
  const exam = await prisma.exam.update({
    where: { id },
    data: { status },
  });

  await invalidateExamsCache();

  return exam;
};
