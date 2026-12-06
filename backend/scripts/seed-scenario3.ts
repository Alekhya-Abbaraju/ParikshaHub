
import prisma from "../src/config/database";

const EXAM_ID = "527ea204-a63b-4724-ad16-85448afa0f9c";

async function main() {
  const applications = await prisma.application.findMany({
    where: {
      examId: EXAM_ID,
      candidate: {
        email: { startsWith: "s3candidate" },
      },
      status: "ACCEPTED",
    },
    select: { id: true },
    orderBy: { id: "asc" },
  });

  console.log(`Found ${applications.length} applications`);

  if (applications.length !== 900) {
    throw new Error("Expected exactly 900 applications");
  }

  let success = 0;
  let failed = 0;

  for (const application of applications) {
    try {
      const response = await fetch(
        `http://localhost:5000/api/admit-cards/${application.id}`,
        { method: "POST" }
      );

      if (!response.ok) {
        failed++;
        console.error("Failed:", application.id, await response.text());
      } else {
        success++;
      }
    } catch (error) {
      failed++;
      console.error("Request error:", application.id, error);
    }

    if ((success + failed) % 100 === 0) {
      console.log(`Processed ${success + failed}/900`);
    }
  }

  console.log({ success, failed });
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
