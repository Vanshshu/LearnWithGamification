import { createServerFn } from "@tanstack/react-start";
import type { GeneratedLesson, GeneratedQuiz } from "./ai-schemas";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Difficulty } from "./adaptive";
import { LANGUAGE_CODES, languageName } from "@/i18n/languages";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function loadScope(topicId: string) {
  const db = await admin();
  const { data: topic } = await db
    .from("topics")
    .select("id, title, description, subject_id, difficulty, subjects(name)")
    .eq("id", topicId)
    .maybeSingle();
  if (!topic) throw new Error("Topic not found.");
  const { data: objectives } = await db
    .from("learning_objectives")
    .select("id, objective")
    .eq("topic_id", topicId)
    .order("sort_order");
  return {
    db,
    topic,
    subjectName: (topic.subjects as { name?: string } | null)?.name ?? "",
    objectives: objectives ?? [],
  };
}

function aiFailure(error: unknown): never {
  const message = error instanceof Error ? error.message : "The AI service is unavailable right now.";
  console.error("AI failure:", message);
  throw new Error(message);
}

/** generateLesson() — content is always bound to subject + topic + objective. */
export const generateLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        topicId: z.string().uuid(),
        objectiveId: z.string().uuid().nullable().default(null),
        difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { aiJson, tutorSystemPrompt, AiError } = await import("./ai.server");
    const { lessonJsonSchema, lessonSchema } = await import("./ai-schemas");
    const { db, topic, subjectName, objectives } = await loadScope(data.topicId);

    const objective =
      objectives.find((o) => o.id === data.objectiveId)?.objective ?? objectives[0]?.objective ?? topic.description;

    // Reuse stored AI content for the same scope instead of paying to regenerate.
    const { data: cached } = await db
      .from("learning_contents")
      .select("id")
      .eq("topic_id", topic.id)
      .eq("difficulty", data.difficulty)
      .eq("source", "AI")
      .eq("status", "PUBLISHED")
      .limit(1)
      .maybeSingle();
    if (cached) return { contentId: cached.id, reused: true };

    try {
      const lesson = await aiJson<GeneratedLesson>({
        system: tutorSystemPrompt({
          subject: subjectName,
          topic: topic.title,
          objective,
          difficulty: data.difficulty,
        }),
        prompt: `Write a short lesson that teaches exactly this learning objective: "${objective}". Use 3 to 5 small sections, simple examples and 3 practice questions. Do not add any other topic.`,
        schema: lessonJsonSchema as unknown as { name: string; schema: Record<string, unknown> },
      });

      const parsed = lessonSchema.safeParse(lesson);
      if (!parsed.success) throw new Error("The AI returned an incomplete lesson. Please try again.");
      const value = parsed.data;

      const sections = [
        { heading: "Introduction", body: value.introduction },
        ...value.sections,
        ...(value.examples.length ? [{ heading: "Examples", body: value.examples.join("\n\n") }] : []),
        ...(value.practice_questions.length
          ? [
              {
                heading: "Practice questions",
                body: value.practice_questions.map((q, i) => `${i + 1}. ${q}`).join("\n"),
              },
            ]
          : []),
      ];

      const { data: inserted, error } = await db
        .from("learning_contents")
        .insert({
          topic_id: topic.id,
          objective_id: data.objectiveId,
          title: value.title,
          difficulty: data.difficulty,
          sections,
          summary: value.summary,
          key_points: value.key_points,
          revision_notes: value.revision_notes,
          estimated_minutes: Math.round(value.estimated_minutes),
          source: "AI",
          status: "PENDING",
          created_by: context.userId,
        })
        .select("id")
        .single();
      if (error || !inserted) throw new Error("We could not save the generated lesson.");

      await db.from("ai_interactions").insert({
        user_id: context.userId,
        topic_id: topic.id,
        kind: "LESSON",
        question: objective,
        answer: value.summary,
      });

      return { contentId: inserted.id, reused: false };
    } catch (error) {
      if (error instanceof AiError) throw new Error(error.message);
      return aiFailure(error);
    }
  });

/** generateExplanation / generateExamples / generateHint / generateSummary / generateRevisionContent */
const tutorKinds = ["EXPLANATION", "EXAMPLES", "HINT", "SUMMARY", "REVISION", "PRACTICE", "TUTOR"] as const;
export type TutorKind = (typeof tutorKinds)[number];

const instructionByKind: Record<TutorKind, string> = {
  EXPLANATION: "Explain the idea below in very simple words, step by step.",
  EXAMPLES: "Give three simple everyday examples for the idea below.",
  HINT: "Give a helpful hint only — do not reveal the full answer.",
  SUMMARY: "Summarise the topic in 5 short bullet points.",
  REVISION: "Create quick revision notes with the most important facts and formulas.",
  PRACTICE: "Create 5 short practice questions with answers at the end.",
  TUTOR: "Answer the student's question clearly and kindly.",
};

export const askTutor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        topicId: z.string().uuid().nullable().default(null),
        kind: z.enum(tutorKinds).default("TUTOR"),
        question: z.string().min(1).max(1000),
        difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
        language: z.enum(LANGUAGE_CODES as [string, ...string[]]).default("en"),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { aiText, tutorSystemPrompt, AiError } = await import("./ai.server");
    const language = languageName(data.language);
    const db = await admin();

    let subject = "general school subjects";
    let topicTitle = "general revision";
    if (data.topicId) {
      const scope = await loadScope(data.topicId);
      subject = scope.subjectName;
      topicTitle = scope.topic.title;
    }

    try {
      const answer = await aiText({
        system: tutorSystemPrompt({ subject, topic: topicTitle, difficulty: data.difficulty, language }),
        prompt: `${instructionByKind[data.kind]} Write the whole answer in ${language}.\n\nStudent: ${data.question}`,
      });
      await db.from("ai_interactions").insert({
        user_id: context.userId,
        topic_id: data.topicId,
        kind: data.kind,
        question: data.question,
        answer,
      });
      return { answer };
    } catch (error) {
      if (error instanceof AiError) throw new Error(error.message);
      return aiFailure(error);
    }
  });

/** generateQuiz() — admin tool, questions stay inside the topic. */
export const generateQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        topicId: z.string().uuid(),
        difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).default("BEGINNER"),
        questionCount: z.number().int().min(3).max(10).default(5),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { aiJson, tutorSystemPrompt, AiError } = await import("./ai.server");
    const { quizJsonSchema, quizSchema } = await import("./ai-schemas");
    const { db, topic, subjectName, objectives } = await loadScope(data.topicId);

    const { data: isAdmin } = await db.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Only admins can generate quizzes.");

    try {
      const generated = await aiJson<GeneratedQuiz>({
        system: tutorSystemPrompt({ subject: subjectName, topic: topic.title, difficulty: data.difficulty }),
        prompt: `Create ${data.questionCount} questions covering these objectives: ${objectives
          .map((o) => o.objective)
          .join("; ") || topic.description}. Mix multiple choice, true/false and short answer. For MCQ give 4 options and the correct option text as correct_answer. For TRUE_FALSE options must be ["True","False"]. For SHORT_ANSWER options must be an empty array.`,
        schema: quizJsonSchema as unknown as { name: string; schema: Record<string, unknown> },
      });

      const parsed = quizSchema.safeParse(generated);
      if (!parsed.success) throw new Error("The AI returned an incomplete quiz. Please try again.");

      const { data: quiz, error } = await db
        .from("quizzes")
        .insert({
          topic_id: topic.id,
          title: parsed.data.title,
          difficulty: data.difficulty as Difficulty,
          source: "AI",
          status: "PENDING",
          created_by: context.userId,
        })
        .select("id")
        .single();
      if (error || !quiz) throw new Error("We could not save the generated quiz.");

      await db.from("questions").insert(
        parsed.data.questions.map((q, index) => ({
          quiz_id: quiz.id,
          prompt: q.prompt,
          question_type: q.question_type,
          options: q.options,
          correct_answer: q.correct_answer,
          explanation: q.explanation,
          sort_order: index + 1,
        })),
      );

      return { quizId: quiz.id, questionCount: parsed.data.questions.length };
    } catch (error) {
      if (error instanceof AiError) throw new Error(error.message);
      return aiFailure(error);
    }
  });

/** generateRecommendation() — blends stored performance with an AI nudge. */
export const generateRecommendation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await admin();
    const { data: progress } = await db
      .from("progress")
      .select("topic_id, mastery, last_score, current_difficulty, topics(title, subject_id, subjects(name))")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false })
      .limit(5);

    if (!progress?.length) {
      const { data: topic } = await db
        .from("topics")
        .select("id, title")
        .eq("is_published", true)
        .order("sort_order")
        .limit(1)
        .maybeSingle();
      return {
        action: topic ? `Start with ${topic.title}` : "Browse the subjects",
        reason: "This is a good first step to begin your learning journey.",
        topicId: topic?.id ?? null,
      };
    }

    const weakest = [...progress].sort((a, b) => Number(a.mastery) - Number(b.mastery))[0]!;
    const title = (weakest.topics as { title?: string } | null)?.title ?? "your last topic";
    const { decideAdaptive } = await import("./adaptive");
    const decision = decideAdaptive(
      Number(weakest.last_score),
      (weakest.current_difficulty as Difficulty) ?? "BEGINNER",
      undefined,
      title,
    );

    await db.from("recommendations").insert({
      user_id: context.userId,
      topic_id: weakest.topic_id,
      action: decision.action,
      reason: decision.reason,
      difficulty: decision.nextDifficulty,
    });

    return { action: decision.action, reason: decision.reason, topicId: weakest.topic_id };
  });
