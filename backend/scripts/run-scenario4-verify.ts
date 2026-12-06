import prisma from "../src/config/database";
import { existsSync } from "fs";

async function main() {
  const cardId = process.argv[2];

  if (!cardId) {
    throw new Error("Pass the admit-card ID as an argument");
  }

  const card = await prisma.admitCard.findUnique({
    where: { id: cardId },
  });

  if (!card) throw new Error("Admit card not found");

  console.log("Current status:", card.status);

  if (card.status !== "GENERATED") {
    throw new Error(`Expected GENERATED, received ${card.status}`);
  }

  if (!card.fileUrl) {
    throw new Error("Generated card has no fileUrl");
  }

  const filePath = `/app/storage/admit-cards/${cardId}.pdf`;

  if (!existsSync(filePath)) {
    throw new Error(`PDF file missing: ${filePath}`);
  }

  console.log("PASS: Interrupted admit card recovered");
  console.log("PASS: Status is GENERATED");
  console.log("PASS: PDF exists in shared storage");
  console.log("File URL:", card.fileUrl);
  console.log("=== SCENARIO 4 PASSED ===");
}

main()
  .catch((error) => {
    console.error("SCENARIO 4 FAILED:", error);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
