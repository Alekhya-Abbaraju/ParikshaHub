import "dotenv/config";
import express from "express";
import cors from "cors";
import prisma from "../../config/database";
import candidateRoutes from "../../routes/candidate.routes";
import applicationRoutes from "../../routes/application.routes";
import examRoutes from "../../routes/exam.routes";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/candidates", candidateRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/exams", examRoutes);

app.get("/health", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ success: true, service: "Candidate Service" });
});

const port = Number(process.env.CANDIDATE_PORT || 5001);

prisma.$connect()
  .then(() => {
    app.listen(port, () => console.log(`Candidate Service running on ${port}`));
  })
  .catch((error) => {
    console.error("Candidate Service startup failed:", error);
    process.exit(1);
  });
