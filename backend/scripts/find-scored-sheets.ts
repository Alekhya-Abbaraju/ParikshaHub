import prisma from "../src/config/database";

async function main() {
  const sheets = await prisma.answerSheet.findMany({
    where: {
      results: { some: {} }
    },
    select: {
      applicationId: true,
      results: {
        select: { id: true }
      }
    },
    take: 10
  });

  console.log(JSON.stringify(sheets, null, 2));
}

main()
  .catch(console.error)
  .finally(async () => prisma.$disconnect());
