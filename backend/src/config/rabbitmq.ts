
import amqp from "amqplib";

let connection: any;
let channel: any;

export const connectRabbitMQ = async () => {
  try {
    connection = await amqp.connect(
      process.env.RABBITMQ_URL || "amqp://guest:guest@localhost:5672"
    );

    channel = await connection.createConfirmChannel();

    console.log("RabbitMQ connected successfully");

    return channel;
  } catch (error) {
    console.error("RabbitMQ connection failed:", error);
    throw error;
  }
};

export const getRabbitChannel = () => {
  if (!channel) {
    throw new Error("RabbitMQ channel is not initialized");
  }

  return channel;
};
