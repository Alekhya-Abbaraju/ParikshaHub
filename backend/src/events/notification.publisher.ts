import { getRabbitChannel } from "../config/rabbitmq";

export const publishCentreReallocationNotification = async (
  details: {
    examId: string;
    centreId: string;
    applicationId: string;
  }
) => {
  const channel = getRabbitChannel();
  const exchange = "parikshahub.events";

  await channel.assertExchange(exchange, "topic", {
    durable: true,
  });

  const event = {
    eventId: `centre-cancelled-${details.examId}-${details.centreId}-${details.applicationId}`,
    eventType: "CENTRE_CANCELLED_REALLOCATION",
    examId: details.examId,
    cancelledCentreId: details.centreId,
    applicationId: details.applicationId,
    occurredAt: new Date().toISOString(),
  };

  channel.publish(
    exchange,
    "centre.cancelled",
    Buffer.from(JSON.stringify(event)),
    {
      persistent: true,
      contentType: "application/json",
    }
  );

  await channel.waitForConfirms();

  console.log(
    "Centre reallocation notification confirmed:",
    details.applicationId
  );
};