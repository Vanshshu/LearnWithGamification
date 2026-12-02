import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { decideAdaptive, masteryFrom, DEFAULT_THRESHOLDS, type AdaptiveThresholds, type Difficulty } from "./adaptive";
import {
  awardXp,
  evaluateBadges,
  getSettings,
  notify,
  progressChallenges,
  touchStreak,
} from "./gamification.server";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Quiz delivered WITHOUT correct answers — grading happens server-side only. */
export const getQuizForAttempt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ quizId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const db = await admin();
    const { data: quiz, error } = await db
      .from("quizzes")
      .select("id, title, topic_id, difficulty, time_limit_seconds, passing_score, status")
      .eq("id", data.quizId)
      .maybeSingle();
    if (error || !quiz || quiz.status !== "PUBLISHED") throw new Error("Quiz not found.");

    const { data: questions } = await db
      .from("questions")
      .select("id, prompt, question_type, options, points, sort_order")
      .eq("quiz_id", quiz.id)
      .order("sort_order");

    const { data: topic } = await db
      .from("topics")
      .select("id, title, subject_id, subjects(name)")
      .eq("id", quiz.topic_id)
      .maybeSingle();

    return {
      quiz,
      topicTitle: topic?.title ?? "",
      subjectName: (topic?.subjects as { name?: string } | null)?.name ?? "",
      questions: questions ?? [],
    };
  });

const submitSchema = z.object({
  quizId: z.string().uuid(),
  timeTakenSeconds: z.number().int().min(0).max(24 * 3600),
  answers: z
    .array(z.object({ questionId: z.string().uuid(), answer: z.string().max(500) }))
    .max(100),
});

function normalise(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ").replace(/[.,!]$/, "");
}

export const submitQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => submitSchema.parse(input))
  .handler(async ({ data, context }) => {
    const userId = context.userId;
    const db = await admin();

    const { data: quiz } = await db
      .from("quizzes")
      .select("id, title, topic_id, difficulty, passing_score")
      .eq("id", data.quizId)
      .maybeSingle();
    if (!quiz) throw new Error("Quiz not found.");

    const { data: questions } = await db
      .from("questions")
      .select("id, prompt, question_type, options, correct_answer, explanation, points, sort_order")
      .eq("quiz_id", quiz.id)
      .order("sort_order");
    if (!questions?.length) throw new Error("This quiz has no questions yet.");

    const answerMap = new Map(data.answers.map((a) => [a.questionId, a.answer]));
    const review = questions.map((q) => {
      const given = answerMap.get(q.id) ?? "";
      const isCorrect = normalise(given) === normalise(q.correct_answer);
      return {
        questionId: q.id,
        prompt: q.prompt,
        questionType: q.question_type,
        options: q.options,
        userAnswer: given,
        correctAnswer: q.correct_answer,
        explanation: q.explanation,
        isCorrect,
      };
    });

    const correctCount = review.filter((r) => r.isCorrect).length;
    const score = Math.round((correctCount / questions.length) * 10000) / 100;
    const passed = score >= quiz.passing_score;

    const { data: attempt, error: attemptError } = await db
      .from("quiz_attempts")
      .insert({
        user_id: userId,
        quiz_id: quiz.id,
        topic_id: quiz.topic_id,
        score,
        correct_count: correctCount,
        total_questions: questions.length,
        time_taken_seconds: data.timeTakenSeconds,
        passed,
        difficulty: quiz.difficulty,
      })
      .select("id")
      .single();
    if (attemptError || !attempt) throw new Error("We could not save your attempt. Please try again.");

    await db.from("attempt_answers").insert(
      review.map((r) => ({
        attempt_id: attempt.id,
        question_id: r.questionId,
        user_answer: r.userAnswer,
        is_correct: r.isCorrect,
      })),
    );

    const settings = await getSettings(db);
    const thresholds: AdaptiveThresholds = settings.thresholds ?? DEFAULT_THRESHOLDS;

    const { data: topic } = await db
      .from("topics")
      .select("id, title, subject_id")
      .eq("id", quiz.topic_id)
      .maybeSingle();

    const { data: existingProgress } = await db
      .from("progress")
      .select("id, quizzes_taken, best_score, mastery, lessons_completed, time_spent_seconds")
      .eq("user_id", userId)
      .eq("topic_id", quiz.topic_id)
      .maybeSingle();

    const decision = decideAdaptive(
      score,
      (quiz.difficulty as Difficulty) ?? "BEGINNER",
      thresholds,
      topic?.title ?? "this topic",
    );

    const mastery = masteryFrom(Number(existingProgress?.mastery ?? 0), score);
    if (existingProgress) {
      await db
        .from("progress")
        .update({
          quizzes_taken: existingProgress.quizzes_taken + 1,
          best_score: Math.max(Number(existingProgress.best_score), score),
          last_score: score,
          mastery,
          current_difficulty: decision.nextDifficulty,
          time_spent_seconds: existingProgress.time_spent_seconds + data.timeTakenSeconds,
          is_completed: mastery >= 70,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingProgress.id);
    } else {
      await db.from("progress").insert({
        user_id: userId,
        topic_id: quiz.topic_id,
        quizzes_taken: 1,
        best_score: score,
        last_score: score,
        mastery,
        current_difficulty: decision.nextDifficulty,
        time_spent_seconds: data.timeTakenSeconds,
        is_completed: mastery >= 70,
      });
    }

    await db.from("profiles").update({ current_difficulty: decision.nextDifficulty }).eq("id", userId);

    await db.from("recommendations").insert({
      user_id: userId,
      topic_id: quiz.topic_id,
      action: decision.action,
      reason: decision.reason,
      difficulty: decision.nextDifficulty,
    });

    let xpEarned = settings.xpRules.quiz;
    if (score >= 90) xpEarned += settings.xpRules.high_score_bonus;
    const award = await awardXp(db, userId, xpEarned, `Quiz: ${quiz.title}`, settings.xpPerLevel, settings.xpRules.coins_per_100_xp);
    await touchStreak(db, userId);
    await progressChallenges(db, userId, "COMPLETE_QUIZ", settings.xpPerLevel);
    const badges = await evaluateBadges(db, userId, settings.xpPerLevel);
    await notify(
      db,
      userId,
      `Quiz result: ${Math.round(score)}%`,
      `${correctCount} of ${questions.length} correct on ${quiz.title}.`,
      "QUIZ_RESULT",
    );

    return {
      attemptId: attempt.id,
      score,
      correctCount,
      total: questions.length,
      accuracy: score,
      passed,
      passingScore: quiz.passing_score,
      timeTakenSeconds: data.timeTakenSeconds,
      review,
      decision,
      xpEarned: award.xp,
      coinsEarned: award.coins,
      leveledUp: award.leveledUp === true,
      badges,
      topicId: quiz.topic_id,
      topicTitle: topic?.title ?? "",
    };
  });

export const completeLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        topicId: z.string().uuid(),
        secondsSpent: z.number().int().min(0).max(4 * 3600).default(0),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const userId = context.userId;
    const db = await admin();
    const settings = await getSettings(db);

    const { data: existing } = await db
      .from("progress")
      .select("id, lessons_completed, time_spent_seconds")
      .eq("user_id", userId)
      .eq("topic_id", data.topicId)
      .maybeSingle();

    if (existing) {
      await db
        .from("progress")
        .update({
          lessons_completed: existing.lessons_completed + 1,
          time_spent_seconds: existing.time_spent_seconds + data.secondsSpent,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      await db.from("progress").insert({
        user_id: userId,
        topic_id: data.topicId,
        lessons_completed: 1,
        time_spent_seconds: data.secondsSpent,
      });
    }

    const award = await awardXp(db, userId, settings.xpRules.lesson, "Lesson completed", settings.xpPerLevel, settings.xpRules.coins_per_100_xp);
    await touchStreak(db, userId);
    await progressChallenges(db, userId, "COMPLETE_LESSON", settings.xpPerLevel);
    const badges = await evaluateBadges(db, userId, settings.xpPerLevel);

    return { xpEarned: award.xp, coinsEarned: award.coins, leveledUp: award.leveledUp === true, badges };
  });

/** Called once when the dashboard loads: streak + daily login XP. */
export const dailyCheckIn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const db = await admin();
    const settings = await getSettings(db);
    const streak = await touchStreak(db, context.userId);
    if (streak.isNewDay) {
      await awardXp(db, context.userId, settings.xpRules.daily_login, "Daily login", settings.xpPerLevel, settings.xpRules.coins_per_100_xp);
      await evaluateBadges(db, context.userId, settings.xpPerLevel);
    }
    return { streak: streak.current, rewarded: streak.isNewDay };
  });

/** Re-loads a finished attempt (used by the result page on refresh). */
export const getAttemptResult = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ attemptId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const db = await admin();
    const { data: attempt } = await db
      .from("quiz_attempts")
      .select("*, quizzes(title, passing_score), topics(title)")
      .eq("id", data.attemptId)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!attempt) throw new Error("Result not found.");

    const { data: answers } = await db
      .from("attempt_answers")
      .select("user_answer, is_correct, questions(id, prompt, question_type, options, correct_answer, explanation, sort_order)")
      .eq("attempt_id", attempt.id);

    const review = (answers ?? [])
      .map((a) => {
        const q = a.questions as {
          id: string;
          prompt: string;
          question_type: string;
          options: string[];
          correct_answer: string;
          explanation: string;
          sort_order: number;
        } | null;
        return {
          questionId: q?.id ?? "",
          prompt: q?.prompt ?? "",
          questionType: q?.question_type ?? "MCQ",
          options: q?.options ?? [],
          userAnswer: a.user_answer,
          correctAnswer: q?.correct_answer ?? "",
          explanation: q?.explanation ?? "",
          isCorrect: a.is_correct,
          sortOrder: q?.sort_order ?? 0,
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const settings = await getSettings(db);
    const decision = decideAdaptive(
      Number(attempt.score),
      (attempt.difficulty as Difficulty) ?? "BEGINNER",
      settings.thresholds ?? DEFAULT_THRESHOLDS,
      (attempt.topics as { title?: string } | null)?.title ?? "this topic",
    );

    return {
      attemptId: attempt.id,
      quizTitle: (attempt.quizzes as { title?: string } | null)?.title ?? "Quiz",
      topicId: attempt.topic_id,
      topicTitle: (attempt.topics as { title?: string } | null)?.title ?? "",
      score: Number(attempt.score),
      correctCount: attempt.correct_count,
      total: attempt.total_questions,
      passed: attempt.passed,
      passingScore: (attempt.quizzes as { passing_score?: number } | null)?.passing_score ?? 60,
      timeTakenSeconds: attempt.time_taken_seconds,
      review,
      decision,
    };
  });
