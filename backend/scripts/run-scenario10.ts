
import "dotenv/config";
import { PrismaClient, ExamStatus } from "@prisma/client";
import {
  createAnswerKey,
  uploadAnswerSheet,
  createNormalizationVersion,
  rescoreExam,
} from "../src/service/scoring.service";

const prisma = new PrismaClient();

async function main() {
  const suffix = Date.now().toString();

  const exam = await prisma.exam.create({
    data: {
      title: "Scenario 10 Re-scoring Test",
      code: `S10-${suffix}`,
      applicationStart: new Date("2026-01-01"),
      applicationEnd: new Date("2027-01-01"),
      examDate: new Date("2027-02-01"),
      status: ExamStatus.COMPLETED,
    },
  });

  const candidates = await Promise.all(
    [1, 2].map((n) =>
      prisma.candidate.create({
        data: {
          name: `Scenario 10 Candidate ${n}`,
          email: `scenario10-${suffix}-${n}@example.com`,
        },
      })
    )
  );

  const applications = await Promise.all(
    candidates.map((candidate) =>
      prisma.application.create({
        data: {
          candidateId: candidate.id,
          examId: exam.id,
        },
      })
    )
  );

  const originalQuestions = [
    { id: "Q1", correctAnswers: ["A"] },
    { id: "Q2", correctAnswers: ["B"] },
    { id: "Q3", correctAnswers: ["C"] },
    { id: "Q4", correctAnswers: ["D"] },
    { id: "Q5", correctAnswers: ["A", "B"] },
  ];

  const revisedQuestions = [
    { id: "Q1", correctAnswers: ["B"] },
    { id: "Q2", correctAnswers: ["C"] },
    { id: "Q3", correctAnswers: ["D"] },
    { id: "Q4", correctAnswers: [], dropped: true },
    { id: "Q5", correctAnswers: ["A", "B"] },
  ];

  const originalKey = await createAnswerKey(
    exam.id,
    originalQuestions,
    "Original published answer key"
  );

  const answerSets = [
    { Q1: "A", Q2: "B", Q3: "C", Q4: "D", Q5: "A" },
    { Q1: "C", Q2: "B", Q3: "E", Q4: "D", Q5: "A" },
  ];

  for (let i = 0; i < applications.length; i++) {
    await uploadAnswerSheet({
      applicationId: applications[i].id,
      examId: exam.id,
      shiftCode: "SHIFT-1",
      answers: answerSets[i],
      imageUrl: `test-answer-sheet-${i + 1}.png`,
    });
  }

  const originalNormalization = await createNormalizationVersion({
    examId: exam.id,
    overallMean: 50,
    overallStdDev: 10,
    reason: "Original shift normalization",
    shifts: [{ shiftCode: "SHIFT-1", mean: 2.75, stdDev: 1.25 }],
  });

  const firstRun = await rescoreExam(
    exam.id,
    originalKey.id,
    originalNormalization.id,
    "Initial scoring"
  );

  const revisedKey = await createAnswerKey(
    exam.id,
    revisedQuestions,
    "Three answers corrected and one question dropped"
  );

  const revisedNormalization = await createNormalizationVersion({
    examId: exam.id,
    overallMean: 50,
    overallStdDev: 10,
    reason: "Recomputed normalization after answer key correction",
    shifts: [{ shiftCode: "SHIFT-1", mean: 1.375, stdDev: 1.125 }],
  });

  const secondRun = await rescoreExam(
    exam.id,
    revisedKey.id,
    revisedNormalization.id,
    "Re-scoring after revised answer key"
  );

  const results = await prisma.candidateResult.findMany({
    where: {
      resultRevisionId: secondRun.revision.id,
    },
    include: {
      answerSheet: true,
    },
    orderBy: { rawMarks: "desc" },
  });

  if (firstRun.sheetsScored !== 2 || secondRun.sheetsScored !== 2) {
    throw new Error("Not all answer sheets were scored");
  }

  if (results.length !== 2) {
    throw new Error("Expected two revised candidate results");
  }

  if (results.some((result) => result.droppedCount !== 1)) {
    throw new Error("Dropped question was not credited correctly");
  }

  const previousResults = await prisma.candidateResult.findMany({
    where: { resultRevisionId: firstRun.revision.id },
  });
  const previousBySheet = new Map(
    previousResults.map((r) => [r.answerSheetId, r])
  );

  for (const current of results) {
    const previous = previousBySheet.get(current.answerSheetId);

    if (!previous || previous.rawMarks === current.rawMarks) {
      throw new Error("Expected revised raw marks to change");
    }

    console.log("MARK CHANGE:", {
      previousRawMarks: previous.rawMarks,
      revisedRawMarks: current.rawMarks,
      previousNormalizedMarks: previous.normalizedMarks,
      revisedNormalizedMarks: current.normalizedMarks,
    });
  }

  if (previousResults.length !== 2) {
    throw new Error("Original results were not preserved");
  }

  console.log("\n=== SCENARIO 10 PASSED ===");
  console.log("Original answer key version:", originalKey.version);
  console.log("Revised answer key version:", revisedKey.version);
  console.log("Original result revision:", firstRun.revision.version);
  console.log("Revised result revision:", secondRun.revision.version);
  console.log("Original sheets scored:", firstRun.sheetsScored);
  console.log("Revised sheets scored:", secondRun.sheetsScored);

  for (const result of results) {
    console.log({
      applicationId: result.answerSheet.applicationId,
      rawMarks: result.rawMarks,
      normalizedMarks: result.normalizedMarks,
      correct: result.correctCount,
      wrong: result.wrongCount,
      dropped: result.droppedCount,
    });
  }
}

main()
  .catch((error) => {
    console.error("SCENARIO 10 FAILED:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
