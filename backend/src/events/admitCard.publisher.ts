import { getRabbitChannel } from "../config/rabbitmq";

export type AdmitCardGenerationPriority = "URGENT" | "BULK";

export const publishAdmitCardGeneration = async (
  admitCard: {
    id: string;
    applicationId: string;
    generationPriority?: string | null;
  }
) => {
  const channel = getRabbitChannel();
  const exchange = "parikshahub.events";
  await channel.assertExchange(exchange, "topic", { durable: true });

  const priority: AdmitCardGenerationPriority =
    admitCard.generationPriority === "URGENT" ? "URGENT" : "BULK";
  const routingKey =
    priority === "URGENT" ? "admit-card.generate.urgent" : "admit-card.generate.bulk";

  const event = {
    eventId: `admit-card-generation-${admitCard.id}`,
    eventType: "ADMIT_CARD_GENERATION_REQUESTED",
    admitCardId: admitCard.id,
    applicationId: admitCard.applicationId,
    generationPriority: priority,
    occurredAt: new Date().toISOString(),
  };

  channel.publish(exchange, routingKey, Buffer.from(JSON.stringify(event)), {
    persistent: true,
    contentType: "application/json",
  });
  await channel.waitForConfirms();
  console.log(`Admit card generation event confirmed (${priority}):`, admitCard.id);
};
