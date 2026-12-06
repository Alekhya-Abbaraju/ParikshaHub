export const paymentPaths = {
  "/api/payments": {
    post: {
      summary: "Initiate a payment",
      tags: ["Payments"],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["applicationId", "amount", "idempotencyKey"],
              properties: {
                applicationId: {
                  type: "string",
                  format: "uuid",
                  example: "21a5a9dd-8d0b-43d6-9ec1-8900c673fca1",
                },
                amount: {
                  type: "number",
                  example: 500,
                },
                idempotencyKey: {
                  type: "string",
                  example: "APP-PAYMENT-2026-001",
                },
              },
            },
          },
        },
      },
      responses: {
        "201": { description: "Payment initiated successfully" },
        "400": { description: "Invalid payment details" },
        "404": { description: "Application not found" },
      },
    },
  },
  "/api/payments/callback": {
    post: {
      summary: "Process payment gateway callback",
      tags: ["Payments"],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["paymentId", "gatewayReference", "status"],
              properties: {
                paymentId: {
                  type: "string",
                  format: "uuid",
                  example: "4f1a7d03-bb9d-4014-8331-6f335c4f97e2",
                },
                gatewayReference: {
                  type: "string",
                  example: "MOCK-TXN-001",
                },
                status: {
                  type: "string",
                  enum: ["SUCCESS", "FAILED"],
                  example: "SUCCESS",
                },
              },
            },
          },
        },
      },
      responses: {
        "200": { description: "Payment callback processed" },
        "404": { description: "Payment not found" },
      },
    },
  },
  "/api/payments/{id}/timeout": {
    post: {
      summary: "Simulate payment timeout",
      description:
        "Marks a pending payment as TIMED_OUT. A late gateway callback may subsequently resolve the payment.",
      tags: ["Payments"],
      parameters: [
        {
          in: "path",
          name: "id",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": {
          description: "Payment timeout processed",
        },
        "404": {
          description: "Payment not found",
        },
      },
    },
  },
  "/api/payments/application/{applicationId}": {
    get: {
      summary: "Get all payments for an application",
      tags: ["Payments"],
      parameters: [
        {
          name: "applicationId",
          in: "path",
          required: true,
          schema: {
            type: "string",
            format: "uuid",
          },
          example: "21a5a9dd-8d0b-43d6-9ec1-8900c673fca1",
        },
      ],
      responses: {
        "200": {
          description: "Application payments retrieved successfully",
        },
        "400": {
          description: "Invalid application ID",
        },
        "500": {
          description: "Unable to fetch application payments",
        },
      },
    },
  },
  "/api/payments/{id}": {
    get: {
      summary: "Get payment by ID",
      tags: ["Payments"],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": { description: "Payment found" },
        "404": { description: "Payment not found" },
      },
    },
  },
};