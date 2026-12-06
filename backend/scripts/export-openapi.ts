import { writeFileSync } from "node:fs";
import swaggerDocument from "../src/docs/swagger";

writeFileSync(
  "../docs/openapi.yaml",
  JSON.stringify(swaggerDocument, null, 2),
  "utf8"
);

console.log("OpenAPI specification exported successfully.");