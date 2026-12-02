/** Generator + evaluator for the "Target Goal" path mini-game. Pure logic, no UI.
 *
 * 3x3 grid: numbers at the corners and centre, operators at the edge middles.
 * The player builds an orthogonal path from START to END; the expression is
 * evaluated left to right (no operator precedence) and must equal the target.
 */
import type { GameLevel, Op } from "./math-game";

export type PathTile = { type: "num"; value: number } | { type: "op"; op: Op };

export type TargetPuzzle = {
  grid: PathTile[][];
  start: [number, number];
  end: [number, number];
  target: number;
};

const RANGE: Record<GameLevel, number> = { BEGINNER: 10, INTERMEDIATE: 20, ADVANCED: 50 };
const MAX_INTERMEDIATE = 999;

export function applyPathOp(op: Op, x: number, y: number): number | null {
  switch (op) {
    case "+":
      return x + y;
    case "-":
      return x >= y ? x - y : null;
    case "×":
      return x * y <= MAX_INTERMEDIATE ? x * y : null;
    case "÷":
      return y > 1 && x % y === 0 ? x / y : null;
  }
}

function rand(max: number, min = 1) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function adjacent(a: [number, number], b: [number, number]) {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
}

const NUM_CELLS: [number, number][] = [
  [0, 0],
  [0, 2],
  [1, 1],
  [2, 0],
  [2, 2],
];
const OP_CELLS: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 2],
  [2, 1],
];

/** All simple orthogonal paths from start to end with 3 or 5 cells. */
export function allPaths(start: [number, number], end: [number, number]): [number, number][][] {
  const paths: [number, number][][] = [];
  const walk = (path: [number, number][], visited: Set<string>) => {
    const last = path[path.length - 1]!;
    if (last[0] === end[0] && last[1] === end[1]) {
      if (path.length >= 3) paths.push([...path]);
      return;
    }
    if (path.length >= 5) return;
    for (const cell of [...NUM_CELLS, ...OP_CELLS]) {
      const key = cell.join(",");
      if (visited.has(key) || !adjacent(last, cell)) continue;
      visited.add(key);
      path.push(cell);
      walk(path, visited);
      path.pop();
      visited.delete(key);
    }
  };
  walk([start], new Set([start.join(",")]));
  return paths;
}

/** Evaluate a path left to right; null when the path is malformed or a step is invalid. */
export function evaluatePath(puzzle: TargetPuzzle, path: [number, number][]): number | null {
  if (path.length === 0) return null;
  const [sr, sc] = puzzle.start;
  if (path[0]![0] !== sr || path[0]![1] !== sc) return null;
  let value: number | null = null;
  let pendingOp: Op | null = null;
  for (let i = 0; i < path.length; i++) {
    const cell = path[i]!;
    const tile = puzzle.grid[cell[0]]?.[cell[1]];
    if (!tile) return null;
    if (i > 0 && !adjacent(path[i - 1]!, cell)) return null;
    if (tile.type === "num") {
      if (i === 0) {
        value = tile.value;
      } else {
        if (pendingOp === null || value === null) return null;
        const next = applyPathOp(pendingOp, value, tile.value);
        if (next === null) return null;
        value = next;
        pendingOp = null;
      }
    } else {
      if (i % 2 === 0) return null;
      pendingOp = tile.op;
    }
  }
  return value;
}

export function makeTargetPuzzle(level: GameLevel = "BEGINNER"): TargetPuzzle {
  const max = RANGE[level];
  const ops: Op[] = ["+", "-", "×", "÷"];
  for (let attempt = 0; attempt < 400; attempt++) {
    const corners = [...NUM_CELLS.filter((c) => !c.includes(1))] as [number, number][];
    const start = corners[Math.floor(Math.random() * corners.length)]!;
    const endCandidates = corners.filter((c) => c[0] !== start[0] || c[1] !== start[1]);
    const end = endCandidates[Math.floor(Math.random() * endCandidates.length)]!;
    const paths = allPaths(start, end);
    if (paths.length === 0) continue;
    const path = paths[Math.floor(Math.random() * paths.length)]!;

    // Pick numbers/operators for the chosen path so it ends exactly on the target.
    const n1 = rand(max);
    const n2 = rand(max);
    const op1 = ops[Math.floor(Math.random() * ops.length)]!;
    const v1 = applyPathOp(op1, n1, n2);
    if (v1 === null) continue;
    const op2 = ops[Math.floor(Math.random() * ops.length)]!;
    // Find n3 so that v1 op2 n3 = target with n3 in range.
    let target: number | null = null;
    let n3: number | null = null;
    for (let t = 0; t < 30; t++) {
      const op2Try = ops[Math.floor(Math.random() * ops.length)]!;
      const n3Try = rand(max);
      const result = applyPathOp(op2Try, v1, n3Try);
      if (result === null || result < 0) continue;
      target = result;
      n3 = n3Try;
      break;
    }
    if (target === null || n3 === null) continue;

    // Fill the path cells in path order, then random decoys elsewhere.
    const grid = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => null as PathTile | null)) as PathTile[][];
    const pathNums = [n1, n2, n3];
    const pathOps = [op1, op2];
    const pathNumByCell = new Map<string, number>();
    const pathOpByCell = new Map<string, Op>();
    path.forEach((cell, i) => {
      if (i % 2 === 0) pathNumByCell.set(cell.join(","), pathNums[i / 2]!);
      else pathOpByCell.set(cell.join(","), pathOps[(i - 1) / 2]!);
    });
    const isNumCell = new Set(NUM_CELLS.map((c) => c.join(",")));
    for (const cell of [...NUM_CELLS, ...OP_CELLS]) {
      const key = cell.join(",");
      if (pathNumByCell.has(key)) {
        grid[cell[0]]![cell[1]] = { type: "num", value: pathNumByCell.get(key)! };
      } else if (pathOpByCell.has(key)) {
        grid[cell[0]]![cell[1]] = { type: "op", op: pathOpByCell.get(key)! };
      } else {
        grid[cell[0]]![cell[1]] = isNumCell.has(key)
          ? { type: "num", value: rand(max) }
          : { type: "op", op: ops[Math.floor(Math.random() * ops.length)]! };
      }
    }
    return { grid: grid as PathTile[][], start, end, target };
  }
  // Deterministic fallback (path 9 + 3 = 12, 12 ÷ 3 = 4).
  return {
    grid: [
      [{ type: "num", value: 9 }, { type: "op", op: "+" }, { type: "num", value: 3 }],
      [{ type: "op", op: "-" }, { type: "num", value: 6 }, { type: "op", op: "÷" }],
      [{ type: "num", value: 5 }, { type: "op", op: "+" }, { type: "num", value: 3 }],
    ],
    start: [0, 0],
    end: [2, 2],
    target: 4,
  };
}
