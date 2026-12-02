/**
 * adaptiveLearningService — pure, shared by client and server.
 * Thresholds come from the backend `app_settings.adaptive_thresholds` row,
 * never hardcoded in UI components.
 */
export type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export const DIFFICULTIES: Difficulty[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

export interface AdaptiveThresholds {
  reinforce_below: number;
  practice_below: number;
  maintain_below: number;
}

export const DEFAULT_THRESHOLDS: AdaptiveThresholds = {
  reinforce_below: 50,
  practice_below: 70,
  maintain_below: 90,
};

export type AdaptiveBand = "REINFORCE" | "PRACTICE" | "MAINTAIN" | "ADVANCE";

export interface AdaptiveDecision {
  band: AdaptiveBand;
  nextDifficulty: Difficulty;
  action: string;
  reason: string;
}

function step(current: Difficulty, direction: -1 | 0 | 1): Difficulty {
  const i = DIFFICULTIES.indexOf(current);
  const next = Math.min(DIFFICULTIES.length - 1, Math.max(0, i + direction));
  return DIFFICULTIES[next]!;
}

export function decideAdaptive(
  score: number,
  current: Difficulty,
  thresholds: AdaptiveThresholds = DEFAULT_THRESHOLDS,
  topicTitle = "this topic",
): AdaptiveDecision {
  if (score < thresholds.reinforce_below) {
    return {
      band: "REINFORCE",
      nextDifficulty: step(current, -1),
      action: `Revise ${topicTitle}`,
      reason: `You scored ${Math.round(score)}%. Let's go over the basics again with easier material.`,
    };
  }
  if (score < thresholds.practice_below) {
    return {
      band: "PRACTICE",
      nextDifficulty: current,
      action: `Practise more of ${topicTitle}`,
      reason: `You scored ${Math.round(score)}%. A little more practice at this level will make it stick.`,
    };
  }
  if (score < thresholds.maintain_below) {
    return {
      band: "MAINTAIN",
      nextDifficulty: current,
      action: `Continue ${topicTitle}`,
      reason: `You scored ${Math.round(score)}%. You're doing well — keep going at this level.`,
    };
  }
  return {
    band: "ADVANCE",
    nextDifficulty: step(current, 1),
    action: `Move up to ${step(current, 1).toLowerCase()} level`,
    reason: `You scored ${Math.round(score)}%. You're ready for harder questions.`,
  };
}

export function masteryFrom(previousMastery: number, score: number): number {
  // Smoothed mastery so one bad day doesn't erase progress.
  return Math.round((previousMastery * 0.6 + score * 0.4) * 100) / 100;
}

export function levelFromXp(xp: number, xpPerLevel = 200): number {
  return Math.max(1, Math.floor(xp / xpPerLevel) + 1);
}

export function levelProgress(xp: number, xpPerLevel = 200): number {
  return Math.round(((xp % xpPerLevel) / xpPerLevel) * 100);
}
