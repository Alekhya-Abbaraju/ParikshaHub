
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

export async function publishResultRevision(examId: string, revisionId: string) {
  return prisma.$transaction(async (tx) => {
    const revision = await tx.resultRevision.findUnique({
      where: { id: revisionId },
      include: {
        results: { select: { answerSheetId: true } },
        exam: { include: { answerSheets: { select: { id: true } } } },
      },
    });

    if (!revision || revision.examId !== examId) {
      throw new Error("Result revision not found for this exam");
    }

    if (revision.publishedAt) {
      return { revision, alreadyPublished: true };
    }

    const latest = await tx.resultRevision.findFirst({
      where: { examId },
      orderBy: { version: "desc" },
      select: { id: true },
    });
    if (latest?.id !== revisionId) {
      throw new Error("Only the latest result revision can be published");
    }

    const expectedSheetIds = new Set(revision.exam.answerSheets.map((sheet) => sheet.id));
    const scoredSheetIds = new Set(revision.results.map((result) => result.answerSheetId));
    if (expectedSheetIds.size === 0 || scoredSheetIds.size !== expectedSheetIds.size ||
        [...expectedSheetIds].some((id) => !scoredSheetIds.has(id))) {
      throw new Error(
        `Cannot publish: ${scoredSheetIds.size} of ${expectedSheetIds.size} answer sheets have been scored in this revision`
      );
    }

    const published = await tx.resultRevision.update({
      where: { id: revisionId },
      data: { publishedAt: new Date() },
    });
    return { revision: published, alreadyPublished: false, sheetsPublished: scoredSheetIds.size };
  });
}

export async function getCandidateResultHistory(applicationId: string) {
  const sheet = await prisma.answerSheet.findUnique({
    where: { applicationId },
    include: {
      results: {
        where: { resultRevision: { publishedAt: { not: null } } },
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
        publishedAt: result.resultRevision.publishedAt,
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



/**
 * Recompute normalization from the complete answer-sheet population for an exam,
 * persist a new immutable normalization version, and create a new result revision.
 * Population standard deviation (N denominator) is used consistently per shift
 * and across the full exam population.
 */
export async function recomputeNormalizationAndRescoreExam(
  examId: string,
  answerKeyVersionId: string,
  reason: string
) {
  return prisma.$transaction(async (tx) => {
    const key = await tx.answerKeyVersion.findUniqueOrThrow({
      where: { id: answerKeyVersionId },
    });
    if (key.examId !== examId) {
      throw new Error("Answer key version does not belong to this exam");
    }

    const sheets = await tx.answerSheet.findMany({
      where: { examId },
      orderBy: { id: "asc" },
    });
    if (sheets.length === 0) {
      throw new Error("Cannot recompute normalization: no answer sheets found");
    }

    const questions = key.questions as unknown as Question[];
    const scored = sheets.map((sheet) => ({
      sheet,
      raw: calculateRaw(questions, sheet.answers as CandidateAnswer),
    }));

    const meanOf = (values: number[]) =>
      values.reduce((sum, value) => sum + value, 0) / values.length;
    const stdDevOf = (values: number[], mean: number) =>
      Math.sqrt(values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length);

    const allMarks = scored.map((item) => item.raw.rawMarks);
    const overallMean = meanOf(allMarks);
    const overallStdDev = stdDevOf(allMarks, overallMean);

    const byShift = new Map<string, number[]>();
    for (const item of scored) {
      const values = byShift.get(item.sheet.shiftCode) ?? [];
      values.push(item.raw.rawMarks);
      byShift.set(item.sheet.shiftCode, values);
    }

    const shiftStats = Array.from(byShift.entries()).map(([shiftCode, values]) => {
      const mean = meanOf(values);
      return { shiftCode, mean, stdDev: stdDevOf(values, mean) };
    });

    const latestNormalization = await tx.normalizationVersion.findFirst({
      where: { examId },
      orderBy: { version: "desc" },
    });
    const normalization = await tx.normalizationVersion.create({
      data: {
        examId,
        version: (latestNormalization?.version ?? 0) + 1,
        overallMean,
        overallStdDev,
        reason: `${reason} (recomputed from ${sheets.length} answer sheets)`,
        shifts: { create: shiftStats },
      },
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
        normalizationVersionId: normalization.id,
        reason,
      },
    });

    const shifts = new Map(shiftStats.map((shift) => [shift.shiftCode, shift]));
    for (const item of scored) {
      const shift = shifts.get(item.sheet.shiftCode);
      if (!shift) throw new Error(`Missing computed normalization for shift ${item.sheet.shiftCode}`);

      const normalizedMarks = shift.stdDev === 0
        ? overallMean
        : ((item.raw.rawMarks - shift.mean) / shift.stdDev) * overallStdDev + overallMean;

      await tx.candidateResult.create({
        data: {
          answerSheetId: item.sheet.id,
          resultRevisionId: revision.id,
          rawMarks: item.raw.rawMarks,
          normalizedMarks: Number(normalizedMarks.toFixed(2)),
          correctCount: item.raw.correctCount,
          wrongCount: item.raw.wrongCount,
          blankCount: item.raw.blankCount,
          droppedCount: item.raw.droppedCount,
          explanation: item.raw.explanation as any,
        },
      });
      await tx.answerSheet.update({
        where: { id: item.sheet.id },
        data: { status: "SCORED" },
      });
    }

    return {
      normalizationVersion: normalization,
      revision,
      sheetsScored: sheets.length,
      population: {
        overallMean,
        overallStdDev,
        shifts: shiftStats,
      },
    };
  });
}
