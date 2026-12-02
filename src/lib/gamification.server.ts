/**
 * gamificationService (server-only). XP, coins, levels, streaks, badges and
 * notifications are ALWAYS awarded here — the frontend can never grant XP.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { levelFromXp } from "./adaptive";

type Admin = SupabaseClient<Database>;

export interface XpRules {
  lesson: number;
  quiz: number;
  high_score_bonus: number;
  daily_login: number;
  challenge: number;
  coins_per_100_xp: number;
}

export const DEFAULT_XP_RULES: XpRules = {
  lesson: 20,
  quiz: 30,
  high_score_bonus: 20,
  daily_login: 10,
  challenge: 50,
  coins_per_100_xp: 10,
};

export async function getSettings(admin: Admin) {
  const { data } = await admin.from("app_settings").select("key, value");
  const map = new Map((data ?? []).map((row) => [row.key, row.value]));
  return {
    thresholds: (map.get("adaptive_thresholds") as never) ?? undefined,
    xpRules: { ...DEFAULT_XP_RULES, ...((map.get("xp_rules") as object) ?? {}) } as XpRules,
    xpPerLevel: ((map.get("level_rules") as { xp_per_level?: number })?.xp_per_level ?? 200) as number,
  };
}

export async function notify(
  admin: Admin,
  userId: string,
  title: string,
  body: string,
  kind = "INFO",
) {
  await admin.from("notifications").insert({ user_id: userId, title, body, kind });
}

export async function awardXp(
  admin: Admin,
  userId: string,
  amount: number,
  reason: string,
  xpPerLevel = 200,
  coinsPer100 = 10,
) {
  if (amount <= 0) return { xp: 0, coins: 0, leveledUp: false };
  const coins = Math.max(1, Math.round((amount / 100) * coinsPer100));

  const { data: profile } = await admin
    .from("profiles")
    .select("xp, coins, level")
    .eq("id", userId)
    .maybeSingle();

  const newXp = (profile?.xp ?? 0) + amount;
  const newCoins = (profile?.coins ?? 0) + coins;
  const newLevel = levelFromXp(newXp, xpPerLevel);
  const leveledUp = newLevel > (profile?.level ?? 1);

  await admin.from("profiles").update({ xp: newXp, coins: newCoins, level: newLevel }).eq("id", userId);
  await admin.from("xp_transactions").insert({ user_id: userId, amount, coins, reason });

  if (leveledUp) {
    await notify(admin, userId, `Level ${newLevel} reached!`, "Keep learning to unlock the next level.", "LEVEL_UP");
  }
  return { xp: amount, coins, leveledUp, newLevel, totalXp: newXp };
}

export async function touchStreak(admin: Admin, userId: string) {
  const today = new Date().toISOString().slice(0, 10);
  const { data: streak } = await admin
    .from("streaks")
    .select("current_streak, longest_streak, last_active_date")
    .eq("user_id", userId)
    .maybeSingle();

  if (!streak) {
    await admin.from("streaks").insert({
      user_id: userId,
      current_streak: 1,
      longest_streak: 1,
      last_active_date: today,
    });
    return { current: 1, isNewDay: true };
  }
  if (streak.last_active_date === today) {
    return { current: streak.current_streak, isNewDay: false };
  }

  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const current = streak.last_active_date === yesterday ? streak.current_streak + 1 : 1;
  await admin
    .from("streaks")
    .update({
      current_streak: current,
      longest_streak: Math.max(current, streak.longest_streak),
      last_active_date: today,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);
  return { current, isNewDay: true };
}

/** Checks every badge rule and awards the ones newly earned. */
export async function evaluateBadges(admin: Admin, userId: string, xpPerLevel = 200) {
  const [{ data: badges }, { data: owned }, { count: lessonCount }, { data: attempts }, { data: streak }] =
    await Promise.all([
      admin.from("badges").select("id, code, name, description, xp_reward, criteria"),
      admin.from("achievements").select("badge_id").eq("user_id", userId),
      admin
        .from("progress")
        .select("lessons_completed")
        .eq("user_id", userId)
        .then((r) => ({
          count: (r.data ?? []).reduce((sum, p) => sum + p.lessons_completed, 0),
        })),
      admin.from("quiz_attempts").select("score, passed, time_taken_seconds").eq("user_id", userId),
      admin.from("streaks").select("current_streak").eq("user_id", userId).maybeSingle(),
    ]);

  const ownedIds = new Set((owned ?? []).map((a) => a.badge_id));
  const passed = (attempts ?? []).filter((a) => a.passed).length;
  const perfect = (attempts ?? []).some((a) => Number(a.score) >= 100);
  const fast = (attempts ?? []).some((a) => a.passed && a.time_taken_seconds > 0 && a.time_taken_seconds < 120);
  const lessons = lessonCount ?? 0;
  const currentStreak = streak?.current_streak ?? 0;

  const earned: { name: string; description: string }[] = [];
  for (const badge of badges ?? []) {
    if (ownedIds.has(badge.id)) continue;
    const criteria = (badge.criteria ?? {}) as { type?: string; count?: number };
    const need = criteria.count ?? 1;
    let ok = false;
    switch (criteria.type) {
      case "lessons":
        ok = lessons >= need;
        break;
      case "quizzes_passed":
        ok = passed >= need;
        break;
      case "perfect_score":
        ok = perfect;
        break;
      case "streak":
        ok = currentStreak >= need;
        break;
      case "fast_quiz":
        ok = fast;
        break;
      default:
        ok = false;
    }
    if (!ok) continue;
    const { error } = await admin.from("achievements").insert({ user_id: userId, badge_id: badge.id });
    if (error) continue;
    earned.push({ name: badge.name, description: badge.description });
    if (badge.xp_reward > 0) {
      await awardXp(admin, userId, badge.xp_reward, `Badge: ${badge.name}`, xpPerLevel);
    }
    await notify(admin, userId, `Badge unlocked: ${badge.name}`, badge.description, "ACHIEVEMENT");
  }
  return earned;
}

/** Advances today's daily challenges of a given goal type. */
export async function progressChallenges(
  admin: Admin,
  userId: string,
  goalType: string,
  xpPerLevel = 200,
) {
  const today = new Date().toISOString().slice(0, 10);
  const { data: challenges } = await admin
    .from("challenges")
    .select("id, title, goal_count, xp_reward, coin_reward")
    .eq("is_active", true)
    .eq("goal_type", goalType);

  for (const challenge of challenges ?? []) {
    const { data: existing } = await admin
      .from("challenge_progress")
      .select("id, progress_count, is_completed")
      .eq("user_id", userId)
      .eq("challenge_id", challenge.id)
      .eq("day", today)
      .maybeSingle();

    const count = (existing?.progress_count ?? 0) + 1;
    const completed = count >= challenge.goal_count;

    if (existing) {
      if (existing.is_completed) continue;
      await admin
        .from("challenge_progress")
        .update({ progress_count: count, is_completed: completed, updated_at: new Date().toISOString() })
        .eq("id", existing.id);
    } else {
      await admin.from("challenge_progress").insert({
        user_id: userId,
        challenge_id: challenge.id,
        day: today,
        progress_count: count,
        is_completed: completed,
      });
    }

    if (completed) {
      await awardXp(admin, userId, challenge.xp_reward, `Challenge: ${challenge.title}`, xpPerLevel);
      await notify(admin, userId, "Daily challenge complete!", challenge.title, "CHALLENGE");
    }
  }
}
