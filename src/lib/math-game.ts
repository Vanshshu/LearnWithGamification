/** Pure helpers for the maths mini-games (no UI, easy to test). */
export type Op = "+" | "-" | "×" | "÷";
export type Problem = { a: number; b: number; op: Op; answer: number };
export type GameLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

const RANGES: Record<GameLevel, number> = { BEGINNER: 10, INTERMEDIATE: 20, ADVANCED: 50 };

function rand(max: number, min = 1) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function makeProblem(level: GameLevel = "BEGINNER"): Problem {
  const max = RANGES[level];
  const ops: Op[] = ["+", "-", "×", "÷"];
  const op = ops[rand(3, 0)] ?? "+";
  if (op === "+") { const a = rand(max * 2), b = rand(max * 2); return { a, b, op, answer: a + b }; }
  if (op === "-") { const a = rand(max * 2), b = rand(a); return { a, b, op, answer: a - b }; }
  const x = rand(Math.min(max, 12), 2), y = rand(Math.min(max, 12), 2);
  if (op === "×") return { a: x, b: y, op, answer: x * y };
  return { a: x * y, b: y, op, answer: x };
}

/** Bot speed in ms per answer for each level. */
export const BOT_MS: Record<GameLevel, [number, number]> = {
  BEGINNER: [3500, 6000],
  INTERMEDIATE: [2500, 4500],
  ADVANCED: [1600, 3200],
};
