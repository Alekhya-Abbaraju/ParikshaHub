
export const scoringPaths = {
  "/api/scoring/answer-keys": {
    post: {
      tags: ["Examination Scoring"],
      summary: "Create a versioned examination answer key",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["examId", "questions", "reason"],
              properties: {
                examId: { type: "string", format: "uuid" },
                reason: { type: "string" },
                questions: {
                  type: "array",
                  items: {
                    type: "object",
                    required: ["id", "correctAnswers"],
                    properties: {
                      id: { type: "string" },
                      correctAnswers: {
                        type: "array",
                        items: { type: "string" }
                      },
                      dropped: { type: "boolean" }
                    }
                  }
                }
              }
            }
          }
        }
      },
      responses: {
        "201": { description: "Answer key version created" },
        "400": { description: "Invalid request" }
      }
    }
  },

"/api/scoring/exams/{examId}/revisions/{revisionId}/publish": {
  post: {
    tags: ["Examination Scoring"],
    summary: "Publish a complete result revision for candidate access",
    parameters: [
      { name: "examId", in: "path", required: true, schema: { type: "string", format: "uuid" } },
      { name: "revisionId", in: "path", required: true, schema: { type: "string", format: "uuid" } }
    ],
    responses: {
      "200": { description: "Result revision published" },
      "400": { description: "Revision is invalid, incomplete, or not the latest revision" }
    }
  }
},

"/api/scoring/answer-sheets/{applicationId}/results": {
  get: {
    tags: ["Examination Scoring"],
    summary: "View candidate marks and revision-wise explanations",
    parameters: [{
      name: "applicationId",
      in: "path",
      required: true,
      schema: { type: "string", format: "uuid" }
    }],
    responses: {
      "200": { description: "Candidate result history" },
      "404": { description: "Answer sheet not found" }
    }
  }
},


"/api/scoring/answer-sheets": {
  post: {
    tags: ["Examination Scoring"],
    summary: "Upload a candidate answer sheet and optional image",
    requestBody: {
      required: true,
      content: {
        "multipart/form-data": {
          schema: {
            type: "object",
            required: [
              "applicationId",
              "examId",
              "shiftCode",
              "answers"
            ],
            properties: {
              applicationId: {
                type: "string",
                format: "uuid"
              },
              examId: {
                type: "string",
                format: "uuid"
              },
              shiftCode: {
                type: "string",
                example: "SHIFT-A"
              },
              answers: {
                type: "string",
                example: "{\"Q1\":\"A\",\"Q2\":\"C\"}",
                description: "Candidate answers as a JSON string"
              },
              image: {
                type: "string",
                format: "binary",
                description: "Optional JPG, JPEG or PNG image (maximum 5 MB)"
              }
            }
          }
        }
      }
    },
    responses: {
      "201": {
        description: "Answer sheet and image reference saved"
      },
      "400": {
        description: "Invalid request or image upload failed"
      }
    }
  }
},


  "/api/scoring/normalizations": {
    post: {
      tags: ["Examination Scoring"],
      summary: "Create a versioned normalization configuration",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: [
                "examId",
                "overallMean",
                "overallStdDev",
                "reason",
                "shifts"
              ],
              properties: {
                examId: { type: "string", format: "uuid" },
                overallMean: { type: "number" },
                overallStdDev: { type: "number" },
                reason: { type: "string" },
                shifts: {
                  type: "array",
                  items: {
                    type: "object",
                    required: ["shiftCode", "mean", "stdDev"],
                    properties: {
                      shiftCode: { type: "string" },
                      mean: { type: "number" },
                      stdDev: { type: "number" }
                    }
                  }
                }
              }
            }
          }
        }
      },
      responses: {
        "201": { description: "Normalization version created" },
        "400": { description: "Invalid request" }
      }
    }
  },

  "/api/scoring/exams/{examId}/rescore": {
    post: {
      tags: ["Examination Scoring"],
      summary: "Rescore all answer sheets using specified versions",
      parameters: [{
        name: "examId",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" }
      }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: [
                "answerKeyVersionId",
                "normalizationVersionId",
                "reason"
              ],
              properties: {
                answerKeyVersionId: { type: "string", format: "uuid" },
                normalizationVersionId: { type: "string", format: "uuid" },
                reason: { type: "string" }
              }
            }
          }
        }
      },
      responses: {
        "200": { description: "Answer sheets rescored and result revision created" },
        "400": { description: "Invalid scoring versions or request" }
      }
    }
  }
};
