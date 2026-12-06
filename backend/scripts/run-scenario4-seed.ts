import prisma from "../src/config/database";

async function main() {
  const id = Date.now().toString();
  const now = new Date();

  const candidate = await prisma.candidate.create({
    data: {
      name: "Scenario 4 Recovery Candidate",
      email: `scenario4-${id}@example.com`,
    },
  });

  const exam = await prisma.exam.create({
    data: {
      title: `Scenario 4 Recovery Exam ${id}`,
      code: `S4-${id}`,
      applicationStart: new Date(now.getTime() - 86400000),
      applicationEnd: new Date(now.getTime() + 86400000),
      examDate: new Date(now.getTime() + 30 * 86400000),
    },
  });

  const application = await prisma.application.create({
    data: {
      candidateId: candidate.id,
      examId: exam.id,
      status: "ACCEPTED",
    },
  });

  const card = await prisma.admitCard.create({
    data: {
      applicationId: application.id,
      rollNumber: `PH-S4-${id}`,
      version: 1,
      status: "GENERATING",
    },
  });

  console.log("SCENARIO 4 CARD ID:", card.id);
  console.log("Initial status:", card.status);
}

main()
  .catch(console.error)
  .finally(async () => prisma.$disconnect());
