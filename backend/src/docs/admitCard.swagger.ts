
export const admitCardPaths = {
  "/api/admit-cards/{applicationId}": {
    post: {
      summary: "Create an admit card for an accepted application",
      tags: ["Admit Cards"],
      parameters: [
        {
          in: "path",
          name: "applicationId",
          required: true,
          schema: {
            type: "string",
            format: "uuid",
          },
        },
      ],
      responses: {
        "201": {
          description: "Admit card generation requested",
        },
        "404": {
          description: "Application not found",
        },
        "409": {
          description: "Application is not accepted",
        },
      },
    },
    get: {
      summary: "Get admit card by application ID",
      tags: ["Admit Cards"],
      parameters: [
        {
          in: "path",
          name: "applicationId",
          required: true,
          schema: {
            type: "string",
            format: "uuid",
          },
        },
      ],
      responses: {
        "200": {
          description: "Admit card details retrieved",
        },
        "404": {
          description: "Admit card not found",
        },
      },
    },
  },
};
