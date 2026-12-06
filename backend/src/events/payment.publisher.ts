
import { getRabbitChannel } from "../config/rabbitmq";

export const publishPaymentCompleted = async (payment: {
  id: string;
  applicationId: string;
  amount: unknown;
}) => {
  const channel = getRabbitChannel();

  const exchange = "parikshahub.events";

  await channel.assertExchange(exchange, "topic", {
    durable: true,
  });

  const event = {
    eventId: `payment-completed-${payment.id}`,
    eventType: "PAYMENT_COMPLETED",
    paymentId: payment.id,
    applicationId: payment.applicationId,
    amount: String(payment.amount),
    occurredAt: new Date().toISOString(),
  };

  await new Promise<void>((resolve, reject) => {
    channel.publish(
      exchange,
      "payment.completed",
      Buffer.from(JSON.stringify(event)),
      {
        persistent: true,
        contentType: "application/json",
      },
      (error: Error | null) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      }
    );
  });

  console.log("PAYMENT_COMPLETED event confirmed:", event.paymentId);
};
