/** Generator for the "Maths Cross" equation-crossword mini-game. Pure logic, no UI.
 *
 * Layout (fixed template, values generated):
 *   [A]  opH   n1   =   r1
 *   opV0  .   opV2   .    .
 *   [n2] opH2  [B]  =   r2
 *   =     .    =     .    .
 *   v1    .   v2     .    .
 *
 * Equations: A opH n1 = r1 | n2 opH2 B = r2 | A opV0 n2 = v1 | n1 opV2 B = v2
 * The two blanks (A and B) are each pinned by one horizontal and one vertical equation.
 */
import type { GameLevel, Op } from "./math-game";

export type CrossTile =
  | { kind: "num"; value: number }
  | { kind: "op"; op: Op | "=" }
  | { kind: "blank" }
  | { kind: "empty" };

export type CrossPuzzle = {
  /** 5x5 tile grid; blanks sit at (0,0) and (2,2). */
  rows: CrossTile[][];
  /** Correct value for blank 1 and blank 2, in that order. */
  answers: [number, number];
  /** The two number choices shown to the player (shuffled). */
  choices: [number, number];
};

const MAX_RESULT = 200;
const RANGE: Record<GameLevel, number> = { BEGINNER: 10, INTERMEDIATE: 20, ADVANCED: 50 };

export function applyOp(op: Op, x: number, y: number): number | null {
  switch (op) {
    case "+":
      return x + y;
    case "-":
      return x >= y ? x - y : null;
    case "×":
      return x * y;
    case "÷":
      return y > 1 && x % y === 0 ? x / y : null;
  }
}

function rand(max: number, min = 1) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOp(x: number, y: number): Op | null {
  const valid: Op[] = [];
  for (const op of ["+", "-", "×", "÷"] as Op[]) {
    const r = applyOp(op, x, y);
    if (r !== null && r <= MAX_RESULT) valid.push(op);
  }
  if (valid.length === 0) return null;
  return valid[Math.floor(Math.random() * valid.length)] ?? null;
}

const N = (value: number): CrossTile => ({ kind: "num", value });
const O = (op: Op | "="): CrossTile => ({ kind: "op", op });
const BLANK: CrossTile = { kind: "blank" };
const EMPTY: CrossTile = { kind: "empty" };

export function makeCrossPuzzle(level: GameLevel = "BEGINNER"): CrossPuzzle {
  const max = RANGE[level];
  for (let attempt = 0; attempt < 300; attempt++) {
    const a = rand(max);
    const b = rand(max);
    const n1 = rand(max);
    const n2 = rand(max);
    if (a === b || n1 === n2) continue;
    const opH = pickOp(a, n1);
    const opV0 = pickOp(a, n2);
    const opH2 = pickOp(n2, b);
    const opV2 = pickOp(n1, b);
    if (!opH || !opV0 || !opH2 || !opV2) continue;
    const r1 = applyOp(opH, a, n1)!;
    const r2 = applyOp(opH2, n2, b)!;
    const v1 = applyOp(opV0, a, n2)!;
    const v2 = applyOp(opV2, n1, b)!;
    // Keep results varied so the puzzle does not collapse into repeats.
    if (new Set([r1, r2, v1, v2]).size < 3) continue;

    const rows: CrossTile[][] = [
      [BLANK, O(opH), N(n1), O("="), N(r1)],
      [O(opV0), EMPTY, O(opV2), EMPTY, EMPTY],
      [N(n2), O(opH2), BLANK, O("="), N(r2)],
      [O("="), EMPTY, O("="), EMPTY, EMPTY],
      [N(v1), EMPTY, N(v2), EMPTY, EMPTY],
    ];
    const choices: [number, number] = Math.random() < 0.5 ? [a, b] : [b, a];
    return { rows, answers: [a, b], choices };
  }
  // Deterministic fallback so callers always receive a valid puzzle.
  return {
    rows: [
      [BLANK, O("+"), N(7), O("="), N(16)],
      [O("+"), EMPTY, O("+"), EMPTY, EMPTY],
      [N(9), O("+"), BLANK, O("="), N(16)],
      [O("="), EMPTY, O("="), EMPTY, EMPTY],
      [N(18), EMPTY, N(14), EMPTY, EMPTY],
    ],
    answers: [9, 7],
    choices: [7, 9],
  };
}
