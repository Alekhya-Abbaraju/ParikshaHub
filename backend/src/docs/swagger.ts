
import { candidatePaths } from "./candidate.swagger";
import { examPaths } from "./exam.swagger";
import { applicationPaths } from "./application.swagger";
import { paymentPaths } from "./payment.swagger";
import { admitCardPaths } from "./admitCard.swagger";
import { allocationPaths } from "./allocation.swagger";
import { hubBatchPaths } from "./hubBatch.swagger";
import { scoringPaths } from "./scoring.swagger";

const swaggerDocument = {
  openapi: "3.0.0",
  info: {
    title: "ParikshaHub API",
    version: "1.0.0",
    description: "State Recruitment Examination Platform API",
  },
  servers: [
    {
      url: "http://localhost:5000",
    },
  ],
  paths: {
    ...candidatePaths,
    ...examPaths,
    ...applicationPaths,
    ...paymentPaths,
    ...admitCardPaths,
    ...allocationPaths,
    ...hubBatchPaths,
    ...scoringPaths,
  },
};

export default swaggerDocument;
