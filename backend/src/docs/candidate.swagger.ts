
export const candidatePaths = {
  "/api/candidates": {
    get: {
      summary: "Get all candidates",
      tags: ["Candidates"],
      responses: {
        "200": {
          description: "List of candidates retrieved successfully",
        },
      },
    },
    post: {
      summary: "Register a new candidate",
      tags: ["Candidates"],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["name", "email"],
              properties: {
                name: {
                  type: "string",
                  example: "Test Candidate",
                },
                email: {
                  type: "string",
                  example: "candidate@example.com",
                },
              },
            },
          },
        },
      },
      responses: {
        "201": { description: "Candidate registered successfully" },
        "400": { description: "Invalid request data" },
        "409": { description: "Email already registered" },
      },
    },
  },

  "/api/candidates/{id}/photo": {
    patch: {
      summary: "Update candidate photo and request admit-card regeneration",
      description:
        "Uploads a new candidate photo. Existing valid admit cards are invalidated and replacement cards are requested for regeneration.",
      tags: ["Candidates"],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: {
            type: "string",
            format: "uuid",
          },
        },
      ],
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["photo"],
              properties: {
                photo: {
                  type: "string",
                  format: "binary",
                  description: "Candidate photo (JPG or PNG, maximum 5 MB)",
                },
              },
            },
          },
        },
      },
      responses: {
        "200": {
          description: "Photo updated and admit-card regeneration requested",
        },
        "400": {
          description: "Photo missing or invalid file type",
        },
        "404": {
          description: "Candidate not found",
        },
        "500": {
          description: "Unable to update candidate photo",
        },
      },
    },
  },


  "/api/candidates/{id}": {
    get: {
      summary: "Get candidate by ID",
      tags: ["Candidates"],
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: {
            type: "string",
            format: "uuid",
          },
        },
      ],
      responses: {
        "200": { description: "Candidate found" },
        "404": { description: "Candidate not found" },
      },
    },
  },
};
