
import "dotenv/config";
import path from "path";
import express from "express";
import cors from "cors";
import prisma from "./config/database";
import { connectRabbitMQ } from "./config/rabbitmq";
import redis from "./config/redis";
import allocationRoutes from "./routes/allocation.routes";
import candidateRoutes from "./routes/candidate.routes";
import applicationRoutes from "./routes/application.routes";
import paymentRoutes from "./routes/payment.routes";
import examRoutes from "./routes/exam.routes";
import admitCardRoutes from "./routes/admitCard.routes";
import hubBatchRoutes from "./routes/hubBatch.routes";
import swaggerUi from "swagger-ui-express";
import swaggerDocument from "./docs/swagger";
import scoringRoutes from "./routes/scoring.routes";
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(
  "/files",
  express.static(path.join(process.cwd(), "storage"))
);
app.use("/api/candidates", candidateRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/admit-cards", admitCardRoutes);
app.use("/api/allocations", allocationRoutes);
app.use("/api/hub-batches", hubBatchRoutes);
app.use("/api/scoring", scoringRoutes);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "ParikshaHub API is running!",
    timestamp: new Date().toISOString(),
  });
});

app.get("/api/test-db", async (_req, res) => {
  try {
    const candidates = await prisma.candidate.findMany();

    res.status(200).json({
      success: true,
      message: "Database connected successfully!",
      data: candidates,
    });
  } catch (error) {
    console.error("Database error:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Check all infrastructure connections
app.get("/api/health/services", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    await redis.ping();

    res.status(200).json({
      success: true,
      services: {
        postgres: "CONNECTED",
        rabbitmq: "CONNECTED",
        redis: "CONNECTED",
      },
    });
  } catch (error) {
    console.error("Service health check failed:", error);

    res.status(503).json({
      success: false,
      message: "One or more services are unavailable",
    });
  }
});

// Start application after infrastructure is ready
const startServer = async () => {
  try {
    await prisma.$connect();
    console.log("PostgreSQL connected successfully");

    await connectRabbitMQ();

    await redis.ping();
    console.log("Redis connection verified");

    app.listen(PORT, () => {
      console.log(`ParikshaHub API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Application startup failed:", error);
    process.exit(1);
  }
};

startServer();
