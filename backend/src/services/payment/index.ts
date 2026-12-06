import "dotenv/config";
import express from "express";
import cors from "cors";
import prisma from "../../config/database";
import { connectRabbitMQ } from "../../config/rabbitmq";
import paymentRoutes from "../../routes/payment.routes";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/payments", paymentRoutes);

app.get("/health", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ success: true, service: "Payment Service" });
});

const port = Number(process.env.PAYMENT_PORT || 5002);

async function start() {
  try {
    await prisma.$connect();
    await connectRabbitMQ();
    app.listen(port, () => console.log(`Payment Service running on ${port}`));
  } catch (error) {
    console.error("Payment Service startup failed:", error);
    process.exit(1);
  }
}

start();
