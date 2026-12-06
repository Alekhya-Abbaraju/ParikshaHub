import "dotenv/config";
import { ConsumeMessage, Channel } from "amqplib";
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
    const photoUrl = admitCard.application.candidate.photoUrl;
    if (photoUrl) {
      const photoPath = path.join(process.cwd(), "storage", "candidate-photos", path.basename(photoUrl));
      if (fs.existsSync(photoPath)) doc.image(photoPath, 420, 125, { fit: [90, 110] });
    }
    doc.text(`Candidate Name: ${admitCard.application.candidate.name}`, { width: 340 });
    doc.moveDown();
    doc.text(`Email: ${admitCard.application.candidate.email}`, { width: 340 });
    doc.moveDown();
    doc.text(`Roll Number: ${admitCard.rollNumber}`, { width: 340 });
    doc.moveDown();
    doc.text(`Examination: ${admitCard.application.exam.title}`, { width: 340 });
    doc.moveDown();
    doc.text(`Exam Code: ${admitCard.application.exam.code}`, { width: 340 });
    doc.moveDown();
    doc.text(`Exam Date: ${admitCard.application.exam.examDate.toDateString()}`, { width: 340 });
    doc.moveDown(3);
    doc.text("Please carry this admit card and a valid photo ID.", { align: "center" });
    doc.end();
  });
  return fileUrl;
};

const processQueueMessage = async (channel: Channel, message: ConsumeMessage) => {
  try {
    const event = JSON.parse(message.content.toString());
    if (event.eventType !== "ADMIT_CARD_GENERATION_REQUESTED") {
      throw new Error("Unsupported event type");
    }

    const card = await prisma.admitCard.findUnique({
      where: { id: event.admitCardId },
      include: { application: { include: { candidate: true, exam: true } } },
    });

    if (!card || card.status === AdmitCardStatus.INVALIDATED ||
        card.status === AdmitCardStatus.GENERATED) {
      channel.ack(message);
      return;
    }

    // Claim only a still-active card. A photo update/centre change can invalidate
    // it while a message is waiting in either queue.
    const claimed = await prisma.admitCard.updateMany({
      where: {
        id: card.id,
        status: { in: [AdmitCardStatus.PENDING, AdmitCardStatus.FAILED, AdmitCardStatus.GENERATING] },
      },
      data: { status: AdmitCardStatus.GENERATING },
    });
    if (claimed.count === 0) {
      channel.ack(message);
      return;
    }

    const fileUrl = await generatePDF(card);

    // Conditional completion prevents an in-flight old PDF from resurrecting
    // a card invalidated while the PDF was being written.
    await prisma.admitCard.updateMany({
      where: { id: card.id, status: AdmitCardStatus.GENERATING },
      data: { status: AdmitCardStatus.GENERATED, fileUrl, generatedAt: new Date() },
    });
    channel.ack(message);
  } catch (error) {
    console.error("Admit card generation failed:", error);
    channel.nack(message, false, true);
  }
};

const startAdmitCardWorker = async () => {
  try {
    const channel = await connectRabbitMQ();
    const exchange = "parikshahub.events";
    const queues = [
      { name: "admit-card.urgent.queue", key: "admit-card.generate.urgent" },
      { name: "admit-card.queue", key: "admit-card.generate.bulk" },
    ];
    await channel.assertExchange(exchange, "topic", { durable: true });
    for (const queue of queues) {
      await channel.assertQueue(queue.name, { durable: true });
      await channel.bindQueue(queue.name, exchange, queue.key);
    }

    const interrupted = await prisma.admitCard.findMany({
      where: { status: { in: [AdmitCardStatus.PENDING, AdmitCardStatus.GENERATING] } },
      select: { id: true, applicationId: true, generationPriority: true },
    });
    for (const card of interrupted) await publishAdmitCardGeneration(card);

    channel.prefetch(1);
    console.log("Admit Card Worker started (urgent queue is consumed first)");
    // Register the urgent consumer first. With prefetch=1 it receives the next
    // available slot before the bulk consumer can take another message.
    await channel.consume("admit-card.urgent.queue", (msg: ConsumeMessage | null) => {
      if (msg) void processQueueMessage(channel, msg);
    });
    await channel.consume("admit-card.queue", (msg: ConsumeMessage | null) => {
      if (msg) void processQueueMessage(channel, msg);
    });
  } catch (error) {
    console.error("Admit Card Worker startup failed:", error);
    process.exit(1);
  }
};

startAdmitCardWorker();
