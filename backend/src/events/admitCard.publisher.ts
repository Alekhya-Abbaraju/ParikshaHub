
import { getRabbitChannel } from "../config/rabbitmq";

export const publishAdmitCardGeneration = async (
  admitCard: {
    id: string;
    applicationId: string;
  }
) => {
  const channel = getRabbitChannel();
  const exchange = "parikshahub.events";

  await channel.assertExchange(exchange, "topic", {
    durable: true,
  });

  const event = {
    eventId: `admit-card-generation-${admitCard.id}`,
    eventType: "ADMIT_CARD_GENERATION_REQUESTED",
    admitCardId: admitCard.id,
    applicationId: admitCard.applicationId,
    occurredAt: new Date().toISOString(),
  };

  channel.publish(
    exchange,
    "admit-card.generate",
    Buffer.from(JSON.stringify(event)),
    {
      persistent: true,
      contentType: "application/json",
    }
  );

  await channel.waitForConfirms();

  console.log("Admit card generation event confirmed:", admitCard.id);
};
