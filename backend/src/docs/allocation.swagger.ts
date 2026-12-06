
export const allocationPaths = {
  "/api/allocations/centres": {
    post: {
      summary: "Register an examination centre",
      tags: ["Allocations"],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["name", "code", "city", "address"],
              properties: {
                name: {
                  type: "string",
                  example: "Hyderabad Government Examination Centre",
                },
                code: {
                  type: "string",
                  example: "HYD-GOV-001",
                },
                city: {
                  type: "string",
                  example: "Hyderabad",
                },
                address: {
                  type: "string",
                  example: "Government Examination Complex, Hyderabad",
                },
                hasAccessibilityFacilities: {
                  type: "boolean",
                  example: true,
                },
              },
            },
          },
        },
      },
      responses: {
        "201": { description: "Centre created successfully" },
        "400": { description: "Invalid centre details" },
      },
    },
  },


"/api/allocations/exam-centres": {
  post: {
    summary: "Configure a centre for an examination",
    tags: ["Allocations"],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["examId", "centreId", "capacity", "accessibleSeatCapacity"],
            properties: {
              examId: {
                type: "string",
                format: "uuid",
                example: "b8736b0e-6b1d-442b-a18d-1d3b17ab3955",
              },
              centreId: {
                type: "string",
                format: "uuid",
                example: "7246fec2-33e2-4fa9-80d2-6fefb75196ff",
              },
              capacity: {
                type: "integer",
                example: 1000,
              },
              accessibleSeatCapacity: {
                type: "integer",
                example: 50,
              },
            },
          },
        },
      },
    },
    responses: {
      "201": { description: "Examination centre configured" },
      "400": { description: "Invalid configuration" },
    },
  },
},



"/api/allocations/preferences": {
  post: {
    summary: "Save candidate centre preferences",
    tags: ["Allocations"],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["applicationId", "requiresAccessibility"],
            properties: {
              applicationId: {
                type: "string",
                format: "uuid",
                example: "21a5a9dd-8d0b-43d6-9ec1-8900c673fca1",
              },
              preferredCentreId: {
                type: "string",
                format: "uuid",
                example: "7246fec2-33e2-4fa9-80d2-6fefb75196ff",
              },
              preferredCity: {
                type: "string",
                example: "Hyderabad",
              },
              requiresAccessibility: {
                type: "boolean",
                example: false,
              },
            },
          },
        },
      },
    },
    responses: {
      "201": { description: "Preferences saved" },
      "400": { description: "Invalid preferences" },
    },
  },
},


  "/api/allocations/exams/{examId}/centres": {
    get: {
      summary: "Get centres configured for an examination",
      tags: ["Allocations"],
      parameters: [
        {
          in: "path",
          name: "examId",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": { description: "Centres retrieved successfully" },
      },
    },
  },

  "/api/allocations/exams/{examId}/allocate": {
    post: {
      summary: "Start or resume examination seat allocation",
      tags: ["Allocations"],
      parameters: [
        {
          in: "path",
          name: "examId",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": { description: "Allocation completed successfully" },
        "400": { description: "Invalid examination ID" },
        "409": { description: "Allocation is already running" },
        "500": { description: "Allocation failed" },
      },
    },
  },
  "/api/allocations/exams/{examId}/centres/{centreId}/cancel": {
    post: {
      summary: "Cancel an examination centre and reallocate candidates",
      tags: ["Allocations"],
      parameters: [
        {
          in: "path",
          name: "examId",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
        {
          in: "path",
          name: "centreId",
          required: true,
          schema: { type: "string", format: "uuid" },
        },
      ],
      responses: {
        "200": {
          description: "Centre cancelled and reallocation attempted",
        },
        "404": {
          description: "Examination centre not found",
        },
        "500": {
          description: "Internal server error",
        },
      },
    },
  },
};
