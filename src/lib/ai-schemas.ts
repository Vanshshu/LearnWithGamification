import { z } from "zod";

/** Strict JSON schemas (Responses API) + zod validation of what comes back. */

export const lessonJsonSchema = {
  name: "lesson",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      title: { type: "string" },
      introduction: { type: "string" },
      sections: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: { heading: { type: "string" }, body: { type: "string" } },
          required: ["heading", "body"],
        },
      },
      examples: { type: "array", items: { type: "string" } },
      key_points: { type: "array", items: { type: "string" } },
      practice_questions: { type: "array", items: { type: "string" } },
      summary: { type: "string" },
      revision_notes: { type: "string" },
      estimated_minutes: { type: "number" },
    },
    required: [
      "title",
      "introduction",
      "sections",
      "examples",
      "key_points",
      "practice_questions",
      "summary",
      "revision_notes",
      "estimated_minutes",
    ],
  },
} as const;

export const lessonSchema = z.object({
  title: z.string().min(3),
  introduction: z.string().min(10),
  sections: z.array(z.object({ heading: z.string(), body: z.string() })).min(1),
  examples: z.array(z.string()),
  key_points: z.array(z.string()),
  practice_questions: z.array(z.string()),
  summary: z.string(),
  revision_notes: z.string(),
  estimated_minutes: z.number().min(1).max(120),
});
export type GeneratedLesson = z.infer<typeof lessonSchema>;

export const quizJsonSchema = {
  name: "quiz",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      title: { type: "string" },
      questions: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            prompt: { type: "string" },
            question_type: { type: "string", enum: ["MCQ", "TRUE_FALSE", "SHORT_ANSWER"] },
            options: { type: "array", items: { type: "string" } },
            correct_answer: { type: "string" },
            explanation: { type: "string" },
          },
          required: ["prompt", "question_type", "options", "correct_answer", "explanation"],
        },
      },
    },
    required: ["title", "questions"],
  },
} as const;

export const quizSchema = z.object({
  title: z.string().min(3),
  questions: z
    .array(
      z.object({
        prompt: z.string().min(5),
        question_type: z.enum(["MCQ", "TRUE_FALSE", "SHORT_ANSWER"]),
        options: z.array(z.string()),
        correct_answer: z.string().min(1),
        explanation: z.string(),
      }),
    )
    .min(1),
});
export type GeneratedQuiz = z.infer<typeof quizSchema>;

export const recommendationJsonSchema = {
  name: "recommendation",
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      action: { type: "string" },
      reason: { type: "string" },
    },
    required: ["action", "reason"],
  },
} as const;

export const recommendationSchema = z.object({ action: z.string(), reason: z.string() });
