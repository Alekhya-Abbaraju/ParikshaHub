import "dotenv/config";
import express from "express";
import cors from "cors";
import prisma from "../../config/database";
import { connectRabbitMQ } from "../../config/rabbitmq";
import allocationRoutes from "../../routes/allocation.routes";
import admitCardRoutes from "../../routes/admitCard.routes";
import scoringRoutes from "../../routes/scoring.routes";
import hubBatchRoutes from "../../routes/hubBatch.routes";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/allocations", allocationRoutes);
app.use("/api/admit-cards", admitCardRoutes);
app.use("/api/scoring", scoringRoutes);
app.use("/api/hub-batches", hubBatchRoutes);

app.get("/health", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ success: true, service: "Examination Service" });
});

const port = Number(process.env.EXAMINATION_PORT || 5003);

async function start() {
  try {
    await prisma.$connect();
    await connectRabbitMQ();
    app.listen(port, () => console.log(`Examination Service running on ${port}`));
  } catch (error) {
    console.error("Examination Service startup failed:", error);
    process.exit(1);
  }
}

start();
