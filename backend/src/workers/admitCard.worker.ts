
import "dotenv/config";
import { ConsumeMessage } from "amqplib";
import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { publishAdmitCardGeneration } from "../events/admitCard.publisher";
import { connectRabbitMQ } from "../config/rabbitmq";
import prisma from "../config/database";
import { AdmitCardStatus } from "@prisma/client";

const generatePDF = async (admitCard: any) => {
  const directory = path.join(process.cwd(), "storage", "admit-cards");

  await fs.promises.mkdir(directory, { recursive: true });

  const fileName = `${admitCard.id}.pdf`;
  const filePath = path.join(directory, fileName);
  const fileUrl = `/files/admit-cards/${fileName}`;

  await new Promise<void>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const stream = fs.createWriteStream(filePath);

    stream.on("finish", resolve);
    stream.on("error", reject);
    doc.on("error", reject);

    doc.pipe(stream);

    doc.fontSize(22).text("PARIKSHAHUB", { align: "center" });
    doc.moveDown();
    doc.fontSize(16).text("ADMIT CARD", { align: "center" });
    doc.moveDown(2);

    doc.fontSize(12);
    // Add candidate photo when available.
    const photoUrl = admitCard.application.candidate.photoUrl;

    if (photoUrl) {
      const photoPath = path.join(
        process.cwd(),
        "storage",
        "candidate-photos",
        path.basename(photoUrl)
      );

      if (fs.existsSync(photoPath)) {
        doc.image(photoPath, 420, 125, {
          fit: [90, 110],
        });
      }
    }
    doc.text(`Candidate Name: ${admitCard.application.candidate.name}`, {
      width: 340,
    });
    doc.moveDown();

    doc.text(`Email: ${admitCard.application.candidate.email}`, {
      width: 340,
    });
    doc.moveDown();

    doc.text(`Roll Number: ${admitCard.rollNumber}`, {
      width: 340,
    });
    doc.moveDown();

    doc.text(`Examination: ${admitCard.application.exam.title}`, {
      width: 340,
    });
    doc.moveDown();

    doc.text(`Exam Code: ${admitCard.application.exam.code}`, {
      width: 340,
    });
    doc.moveDown();

    doc.text(
      `Exam Date: ${admitCard.application.exam.examDate.toDateString()}`,
      { width: 340 }
    );

    doc.moveDown(3);
    doc.text("Please carry this admit card and a valid photo ID.", {
      align: "center",
    });

    doc.end();
  });

  return fileUrl;
};

const startAdmitCardWorker = async () => {
  try {
    const channel = await connectRabbitMQ();

    const exchange = "parikshahub.events";
    const queue = "admit-card.queue";

    await channel.assertExchange(exchange, "topic", { durable: true });
    await channel.assertQueue(queue, { durable: true });
    await channel.bindQueue(queue, exchange, "admit-card.generate");
    // Recover jobs interrupted by a previous worker shutdown.
    const interruptedCards = await prisma.admitCard.findMany({
      where: {
        status: {
          in: [AdmitCardStatus.PENDING, AdmitCardStatus.GENERATING],
        },
      },
      select: {
        id: true,
        applicationId: true,
      },
    });

    console.log(`Recovering ${interruptedCards.length} pending/interrupted admit cards`);

    for (const card of interruptedCards) {
      await publishAdmitCardGeneration(card);
    }

    channel.prefetch(1);

    console.log("Admit Card Worker started");
    console.log("Waiting for admit card generation events...");

    await channel.consume(
      queue,
      async (message: ConsumeMessage | null) => {
        if (!message) return;

        try {
          const event = JSON.parse(message.content.toString());

          if (event.eventType !== "ADMIT_CARD_GENERATION_REQUESTED") {
            throw new Error("Unsupported event type");
          }

          const admitCard = await prisma.admitCard.findUnique({
            where: { id: event.admitCardId },
            include: {
              application: {
                include: {
                  candidate: true,
                  exam: true,
                },
              },
            },
          });

          if (!admitCard) {
            console.error("Admit card not found:", event.admitCardId);
            channel.ack(message);
            return;
          }

          if (admitCard.status === AdmitCardStatus.GENERATED) {
            console.log("Admit card already generated:", admitCard.id);
            channel.ack(message);
            return;
          }

          await prisma.admitCard.update({
            where: { id: admitCard.id },
            data: { status: AdmitCardStatus.GENERATING },
          });
          const fileUrl = await generatePDF(admitCard);

          await prisma.admitCard.update({
            where: { id: admitCard.id },
            data: {
              status: AdmitCardStatus.GENERATED,
              fileUrl,
              generatedAt: new Date(),
            },
          });

          console.log("Admit card PDF generated:", fileUrl);

          channel.ack(message);
        } catch (error) {
          console.error("Admit card generation failed:", error);

          // Requeue so the worker can retry after a transient failure.
          channel.nack(message, false, true);
        }
      }
    );
  } catch (error) {
    console.error("Admit Card Worker startup failed:", error);
    process.exit(1);
  }
};

startAdmitCardWorker();
