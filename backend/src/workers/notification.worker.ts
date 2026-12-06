
import "dotenv/config";
import { connectRabbitMQ } from "../config/rabbitmq";
import prisma from "../config/database";
import { ConsumeMessage } from "amqplib";

const startNotificationWorker = async () => {
  try {
    const channel = await connectRabbitMQ();

    const exchange = "parikshahub.events";
    const queue = "notification.queue";

    await channel.assertExchange(exchange, "topic", {
      durable: true,
    });

    await channel.assertQueue(queue, {
      durable: true,
    });

    await channel.bindQueue(
      queue,
      exchange,
      "payment.completed"
    );

    await channel.bindQueue(
      queue,
      exchange,
      "centre.cancelled"
    );
    channel.prefetch(1);

    console.log("Notification Worker started");
    console.log("Waiting for PAYMENT_COMPLETED events...");

    await channel.consume(queue, async (message: ConsumeMessage | null) => {
      if (!message) return;

      try {
        const event = JSON.parse(message.content.toString());

        // Check whether this event was already processed.
        const existingNotification = await prisma.notificationLog.findUnique({
          where: {
            eventId: event.eventId,
          },
        });

        if (existingNotification) {
          console.log("Duplicate event ignored:", event.eventId);
          channel.ack(message);
          return;
        }

        // Record the event before simulating the notification.
        await prisma.notificationLog.create({
          data: {
            eventId: event.eventId,
            eventType: event.eventType,
            paymentId: event.paymentId ?? null,
            applicationId: event.applicationId,
            status: "PROCESSED",
          },
        });

        console.log("--------------------------------");
        console.log("SMS NOTIFICATION SIMULATED");
        console.log("Event:", event.eventType);
        console.log("Payment ID:", event.paymentId);
        console.log("Application ID:", event.applicationId);
        console.log("Amount: ₹", event.amount);
        console.log("--------------------------------");
        console.log("SMS NOTIFICATION SIMULATED");
        console.log("Event:", event.eventType);
        console.log("Application ID:", event.applicationId);

        if (event.eventType === "PAYMENT_COMPLETED") {
          console.log("Payment ID:", event.paymentId);
          console.log("Amount: ₹", event.amount);
        }

        if (event.eventType === "CENTRE_CANCELLED_REALLOCATION") {
          console.log("Cancelled Centre ID:", event.cancelledCentreId);
          console.log("Exam ID:", event.examId);
          console.log("Message: Your examination centre has changed.");
        }

        console.log("--------------------------------");
        channel.ack(message);
      } catch (error) {
        console.error("Notification processing failed:", error);

        channel.nack(message, false, false);
      }
    });
  } catch (error) {
    console.error("Notification Worker startup failed:", error);
    process.exit(1);
  }
};

startNotificationWorker();
