
export const applicationPaths = {
  "/api/applications": {
    get: {
      summary: "Get all applications",
      tags: ["Applications"],
      responses: {
        "200": { description: "Applications retrieved successfully" },
      },
    },
    post: {
      summary: "Submit a new application",
      tags: ["Applications"],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["candidateId", "examId"],
              properties: {
                candidateId: {
                  type: "string",
                  format: "uuid",
                  example: "8935636c-7e2a-428c-9a8a-7fc5f7cf8d51",
                },
                examId: {
                  type: "string",
                  format: "uuid",
                  example: "b8736b0e-6b1d-442b-a18d-1d3b17ab3955",
                },
              },
            },
          },
        },
      },
      responses: {
        "201": { description: "Application submitted successfully" },
        "400": { description: "Invalid data or application window closed" },
        "404": { description: "Candidate or exam not found" },
        "409": { description: "Duplicate application" },
      },
    },
  },

  "/api/applications/{id}": {
    get: {
      summary: "Get application by ID",
      tags: ["Applications"],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": { description: "Application found" },
        "404": { description: "Application not found" },
      },
    },
  },

  "/api/applications/candidate/{candidateId}": {
    get: {
      summary: "Get applications by candidate",
      tags: ["Applications"],
      parameters: [
        {
          name: "candidateId",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": { description: "Candidate applications retrieved" },
      },
    },
  },
};
