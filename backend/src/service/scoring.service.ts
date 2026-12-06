
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type Question = {
  id: string;
  correctAnswers: string[];
  dropped?: boolean;
};

type CandidateAnswer = Record<string, string>;

function calculateRaw(
  questions: Question[],
  answers: CandidateAnswer
) {
  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;
  let droppedCount = 0;

  const explanation: Array<Record<string, unknown>> = [];

  for (const question of questions) {
    const answer = answers[question.id];

    if (question.dropped) {
      droppedCount++;
      explanation.push({
        questionId: question.id,
        status: "DROPPED",
        marks: 1,
        reason: "Question dropped; everyone receives one mark.",
      });
    } else if (!answer) {
      blankCount++;
      explanation.push({
        questionId: question.id,
        status: "BLANK",
        marks: 0,
      });
    } else if (question.correctAnswers.includes(answer)) {
      correctCount++;
      explanation.push({
        questionId: question.id,
        status: "CORRECT",
        marks: 1,
      });
    } else {
      wrongCount++;
      explanation.push({
        questionId: question.id,
        status: "WRONG",
        marks: -0.25,
      });
    }
  }

  const rawMarks =
    correctCount - wrongCount * 0.25 + droppedCount;

  return {
    rawMarks,
    correctCount,
    wrongCount,
    blankCount,
    droppedCount,
    explanation,
  };
}

export async function createAnswerKey(
  examId: string,
  questions: Question[],
  reason: string
) {
  const latest = await prisma.answerKeyVersion.findFirst({
    where: { examId },
    orderBy: { version: "desc" },
  });

  return prisma.answerKeyVersion.create({
    data: {
      examId,
      version: (latest?.version ?? 0) + 1,
      questions: questions as any,
      reason,
    },
  });
}

export async function uploadAnswerSheet(input: {
  applicationId: string;
  examId: string;
  shiftCode: string;
  answers: CandidateAnswer;
  imageUrl?: string;
}) {
  return prisma.answerSheet.upsert({
    where: { applicationId: input.applicationId },
    create: {
      ...input,
      answers: input.answers as any,
    },
    update: {
      answers: input.answers as any,
      imageUrl: input.imageUrl,
    },
  });
}

export async function createNormalizationVersion(input: {
  examId: string;
  overallMean: number;
  overallStdDev: number;
  reason: string;
  shifts: Array<{ shiftCode: string; mean: number; stdDev: number }>;
}) {
  const latest = await prisma.normalizationVersion.findFirst({
    where: { examId: input.examId },
    orderBy: { version: "desc" },
  });

  return prisma.normalizationVersion.create({
    data: {
      examId: input.examId,
      version: (latest?.version ?? 0) + 1,
      overallMean: input.overallMean,
      overallStdDev: input.overallStdDev,
      reason: input.reason,
      shifts: {
        create: input.shifts,
      },
    },
    include: { shifts: true },
  });
}

export async function rescoreExam(
  examId: string,
  answerKeyVersionId: string,
  normalizationVersionId: string,
  reason: string
) {
  return prisma.$transaction(async (tx) => {
    const key = await tx.answerKeyVersion.findUniqueOrThrow({
      where: { id: answerKeyVersionId },
    });

    const normalization =
      await tx.normalizationVersion.findUniqueOrThrow({
        where: { id: normalizationVersionId },
        include: { shifts: true },
      });

    if (key.examId !== examId || normalization.examId !== examId) {
      throw new Error("Scoring versions do not belong to this exam");
    }

    const questions = key.questions as unknown as Question[];

    const sheets = await tx.answerSheet.findMany({
      where: { examId },
      orderBy: { id: "asc" },
    });

    const latestRevision = await tx.resultRevision.findFirst({
      where: { examId },
      orderBy: { version: "desc" },
    });

    const revision = await tx.resultRevision.create({
      data: {
        examId,
        version: (latestRevision?.version ?? 0) + 1,
        answerKeyVersionId,
        normalizationVersionId,
        reason,
      },
    });

    const shifts = new Map(
      normalization.shifts.map((s) => [s.shiftCode, s])
    );

    for (const sheet of sheets) {
      const shift = shifts.get(sheet.shiftCode);
      if (!shift) {
        throw new Error(`Missing normalization for shift ${sheet.shiftCode}`);
      }

      const raw = calculateRaw(
        questions,
        sheet.answers as CandidateAnswer
      );

      const normalizedMarks =
        shift.stdDev === 0
          ? normalization.overallMean
          : ((raw.rawMarks - shift.mean) / shift.stdDev) *
              normalization.overallStdDev +
            normalization.overallMean;

      await tx.candidateResult.create({
        data: {
          answerSheetId: sheet.id,
          resultRevisionId: revision.id,
          rawMarks: raw.rawMarks,
          normalizedMarks: Number(normalizedMarks.toFixed(2)),
          correctCount: raw.correctCount,
          wrongCount: raw.wrongCount,
          blankCount: raw.blankCount,
          droppedCount: raw.droppedCount,
          explanation: raw.explanation as any,
        },
      });

      await tx.answerSheet.update({
        where: { id: sheet.id },
        data: { status: "SCORED" },
      });
    }

    return {
      revision,
      sheetsScored: sheets.length,
    };
  });
}

export async function getCandidateResultHistory(applicationId: string) {
  const sheet = await prisma.answerSheet.findUnique({
    where: { applicationId },
    include: {
      results: {
        include: {
          resultRevision: true,
        },
        orderBy: {
          scoredAt: "asc",
        },
      },
    },
  });

  if (!sheet) {
    throw new Error("Answer sheet not found");
  }

  return {
    applicationId,
    answerSheetId: sheet.id,
    imageUrl: sheet.imageUrl,
    revisions: sheet.results.map((result, index, all) => {
      const previous = all[index - 1];

      return {
        revision: result.resultRevision.version,
        reason: result.resultRevision.reason,
        answerKeyVersion: result.resultRevision.answerKeyVersionId,
        normalizationVersion: result.resultRevision.normalizationVersionId,
        rawMarks: result.rawMarks,
        normalizedMarks: result.normalizedMarks,
        previousRawMarks: previous?.rawMarks ?? null,
        previousNormalizedMarks: previous?.normalizedMarks ?? null,
        rawMarksChange: previous
          ? Number((result.rawMarks - previous.rawMarks).toFixed(2))
          : null,
        normalizedMarksChange: previous
          ? Number((result.normalizedMarks - previous.normalizedMarks).toFixed(2))
          : null,
        correctCount: result.correctCount,
        wrongCount: result.wrongCount,
        blankCount: result.blankCount,
        droppedCount: result.droppedCount,
        explanation: result.explanation,
      };
    }),
  };
}

