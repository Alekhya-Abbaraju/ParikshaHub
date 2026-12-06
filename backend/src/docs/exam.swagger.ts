
export const examPaths = {
  "/api/exams": {
    get: {
      summary: "Get all exams",
      tags: ["Exams"],
      responses: {
        "200": { description: "Exams retrieved successfully" },
      },
    },
    post: {
      summary: "Create a new exam",
      tags: ["Exams"],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: [
                "title",
                "code",
                "applicationStart",
                "applicationEnd",
                "examDate",
              ],
              properties: {
                title: { type: "string", example: "State Group 2 Examination" },
                code: { type: "string", example: "SG2-2026" },
                description: { type: "string", example: "State recruitment examination" },
                applicationStart: { type: "string", format: "date-time" },
                applicationEnd: { type: "string", format: "date-time" },
                examDate: { type: "string", format: "date-time" },
              },
            },
          },
        },
      },
      responses: {
        "201": { description: "Exam created successfully" },
        "400": { description: "Invalid request data" },
        "409": { description: "Exam code already exists" },
      },
    },
  },
  "/api/exams/{id}": {
    get: {
      summary: "Get exam by ID",
      tags: ["Exams"],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": { description: "Exam found" },
        "404": { description: "Exam not found" },
      },
    },
  },
  "/api/exams/{id}/status": {
    patch: {
      summary: "Update exam status",
      tags: ["Exams"],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["status"],
              properties: {
                status: {
                  type: "string",
                  enum: ["DRAFT", "PUBLISHED", "APPLICATION_CLOSED", "COMPLETED"],
                  example: "PUBLISHED",
                },
              },
            },
          },
        },
      },
      responses: {
        "200": { description: "Exam status updated" },
        "400": { description: "Invalid status" },
        "404": { description: "Exam not found" },
      },
    },
  },
};
