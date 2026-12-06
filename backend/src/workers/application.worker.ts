
import "dotenv/config";
import { ConsumeMessage } from "amqplib";
import { connectRabbitMQ } from "../config/rabbitmq";
import prisma from "../config/database";
import { PaymentStatus } from "@prisma/client";

const startApplicationWorker = async () => {
  try {
    const channel = await connectRabbitMQ();
    const exchange = "parikshahub.events";
    const queue = "application.queue";

    await channel.assertExchange(exchange, "topic", {
      durable: true,
    });

    await channel.assertQueue(queue, { durable: true });
    await channel.bindQueue(queue, exchange, "payment.completed");
    channel.prefetch(1);

    console.log("Application Worker started");
    console.log("Waiting for PAYMENT_COMPLETED events...");

    await channel.consume(
      queue,
      async (message: ConsumeMessage | null) => {
        if (!message) return;

        try {
          const event = JSON.parse(message.content.toString());

          if (event.eventType !== "PAYMENT_COMPLETED") {
            throw new Error("Unsupported event type");
          }

          const processed = await prisma.$transaction(async (tx) => {
            const payment = await tx.payment.findUnique({
              where: { id: event.paymentId },
            });

            if (!payment || payment.status !== PaymentStatus.SUCCESS) {
              throw new Error("Successful payment not found");
            }

            const inserted = await tx.applicationEventLog.createMany({
              data: [
                {
                  eventId: event.eventId,
                  eventType: event.eventType,
                  applicationId: payment.applicationId,
                },
              ],
              skipDuplicates: true,
            });

            if (inserted.count === 0) {
              return false;
            }

            await tx.application.update({
              where: { id: payment.applicationId },
              data: { status: "UNDER_REVIEW" },
            });

            return true;
          });

          if (!processed) {
            console.log("Duplicate application event ignored:", event.eventId);
          } else {
            console.log("--------------------------------");
            console.log("APPLICATION PROCESSING COMPLETED");
            console.log("Application ID:", event.applicationId);
            console.log("New Status: UNDER_REVIEW");
            console.log("--------------------------------");
          }

          channel.ack(message);
        } catch (error) {
          console.error("Application processing failed:", error);
          channel.nack(message, false, false);
        }
      }
    );
  } catch (error) {
    console.error("Application Worker startup failed:", error);
    process.exit(1);
  }
};

startApplicationWorker();
