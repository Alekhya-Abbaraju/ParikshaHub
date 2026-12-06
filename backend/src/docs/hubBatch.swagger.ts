
export const hubBatchPaths = {
  "/api/hub-batches": {
    post: {
      tags: ["Hub Batch Upload"],
      summary: "Start or resume a batch upload",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["hubId", "batchHash", "totalChunks"],
              properties: {
                hubId: { type: "string" },
                batchHash: { type: "string" },
                totalChunks: { type: "integer", minimum: 1 }
              }
            }
          }
        }
      },
      responses: {
        "201": { description: "Batch created" },
        "200": { description: "Existing batch found; resume upload" }
      }
    }
  },
  "/api/hub-batches/{id}/chunks": {
    post: {
      tags: ["Hub Batch Upload"],
      summary: "Upload or retry a batch chunk",
      parameters: [{
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string" }
      }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["chunkIndex", "records"],
              properties: {
                chunkIndex: { type: "integer", minimum: 0 },
                records: {
                  type: "array",
                  items: {
                    type: "object",
                    required: ["candidateId", "examId"],
                    properties: {
                      candidateId: { type: "string", format: "uuid" },
                      examId: { type: "string", format: "uuid" }
                    }
                  }
                }
              }
            }
          }
        }
      },
      responses: {
        "200": { description: "Chunk received" },
        "409": { description: "Batch already completed" }
      }
    }
  },
  "/api/hub-batches/{id}/complete": {
    post: {
      tags: ["Hub Batch Upload"],
      summary: "Complete and process a batch",
      parameters: [{
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string" }
      }],
      responses: {
        "200": { description: "Batch processed or already completed" },
        "409": { description: "Batch upload is incomplete" }
      }
    }
  }
};
