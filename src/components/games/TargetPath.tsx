import { useEffect, useState } from "react";
import { Flag } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useProfile } from "@/hooks/useAuth";
import { difficultyKey } from "@/i18n/difficulty";
import type { GameLevel } from "@/lib/math-game";
import { evaluatePath, makeTargetPuzzle, type TargetPuzzle } from "@/lib/target-path";
import { cn } from "@/lib/utils";
import { DuelEnd, DuelShell, GameControls } from "./DuelShell";

const DURATION = 120;
const BOT_MS: Record<GameLevel, [number, number]> = {
  BEGINNER: [7000, 13000],
  INTERMEDIATE: [5000, 10000],
  ADVANCED: [3500, 8000],
};

type Cell = [number, number];

export function TargetPathGame({ level, onExit }: { level: GameLevel; onExit: () => void }) {
  const { t } = useTranslation();
  const { data: profile } = useProfile();
  const [puzzle, setPuzzle] = useState<TargetPuzzle>(() => makeTargetPuzzle(level));
  const [path, setPath] = useState<Cell[]>([]);
  const [me, setMe] = useState(0);
  const [bot, setBot] = useState(0);
  const [left, setLeft] = useState(DURATION);
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
  const done = left <= 0;

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [done]);

  useEffect(() => {
    if (done) return;
    const [lo, hi] = BOT_MS[level];
    const id = setTimeout(() => setBot((b) => b + 1), lo + Math.random() * (hi - lo));
    return () => clearTimeout(id);
  }, [level, bot, done]);

  function nextPuzzle() {
    setPuzzle(makeTargetPuzzle(level));
    setPath([]);
  }

  function tap(r: number, c: number) {
    if (done || flash) return;
    const cell: Cell = [r, c];
    if (path.length === 0) {
      if (r === puzzle.start[0] && c === puzzle.start[1]) setPath([cell]);
      return;
    }
    const last = path[path.length - 1]!;
    if (last[0] === r && last[1] === c) return;
    if (path.some((p) => p[0] === r && p[1] === c)) return;
    if (Math.abs(last[0] - r) + Math.abs(last[1] - c) !== 1) return;
    const next = [...path, cell];
    setPath(next);
    if (r === puzzle.end[0] && c === puzzle.end[1]) {
      const value = evaluatePath(puzzle, next);
      const solved = value === puzzle.target;
      setFlash(solved ? "ok" : "bad");
      if (solved) setMe((m) => m + 1);
      setTimeout(() => {
        setFlash(null);
        if (solved) nextPuzzle();
        else setPath([]);
      }, 600);
    }
  }

  function undo() {
    if (flash || path.length === 0) return;
    setPath((p) => p.slice(0, -1));
  }

  function clearAll() {
    if (flash || path.length === 0) return;
    setPath([]);
  }

  function restart() {
    setMe(0);
    setBot(0);
    setLeft(DURATION);
    nextPuzzle();
  }

  const inPath = (r: number, c: number) => path.some((p) => p[0] === r && p[1] === c);
  const expr = path
    .map(([r, c]) => {
      const tile = puzzle.grid[r]?.[c];
      return tile ? (tile.type === "num" ? String(tile.value) : tile.op) : "";
    })
    .join(" ");
  const running = path.length % 2 === 1 ? evaluatePath(puzzle, path) : null;

  return (
    <DuelShell
      left={left}
      me={me}
      bot={bot}
      meEmoji={profile?.avatar_emoji ?? "🙂"}
      meName={profile?.full_name || t("games.you")}
      meSub={t("common.levelShort", { level: profile?.level ?? 1 })}
      botSub={t(difficultyKey(level))}
      onExit={onExit}
      flash={flash}
    >
      <div className="relative mt-4 flex min-h-[400px] flex-col items-center justify-center">
        {done ? (
          <DuelEnd
            title={me > bot ? t("games.win") : me === bot ? t("games.draw") : t("games.lose")}
            onRestart={restart}
            onExit={onExit}
          />
        ) : (
          <>
            <p className="flex items-center gap-2 text-sm font-bold tracking-wide text-game-foreground/50">
              <Flag className="h-4 w-4" aria-hidden /> {t("games.targetGoal")}
            </p>
            <p className="mt-1 text-5xl font-bold text-game-tile">{puzzle.target}</p>
            <p className="mt-2 h-6 text-sm text-game-foreground/70">
              {expr || t("games.startHint")}
              {running !== null ? ` = ${running}` : ""}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-3 py-8">
              {puzzle.grid.map((row, r) =>
                row.map((tile, c) => {
                  const isStart = r === puzzle.start[0] && c === puzzle.start[1];
                  const isEnd = r === puzzle.end[0] && c === puzzle.end[1];
                  const selected = inPath(r, c);
                  const isNum = tile.type === "num";
                  const chip = isStart ? (
                    <span className="absolute -top-6 left-1/2 -translate-x-1/2 rounded-lg border-2 border-game-cream bg-game px-2 py-0.5 text-[10px] font-bold tracking-wider text-game-cream">
                      {t("games.startTile")}
                    </span>
                  ) : isEnd ? (
                    <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 rounded-lg border-2 border-game-cream bg-game px-2 py-0.5 text-[10px] font-bold tracking-wider text-game-cream">
                      {t("games.endTile")}
                    </span>
                  ) : null;
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => tap(r, c)}
                      className={cn(
                        "relative flex h-14 w-14 items-center justify-center text-xl font-bold sm:h-16 sm:w-16",
                        isNum ? "rounded-2xl" : "rounded-full",
                        isStart || isEnd ? "bg-game-cream text-game-tile-foreground" : "bg-game-tile text-game-tile-foreground",
                        selected && "ring-2 ring-game-cream ring-offset-2 ring-offset-game",
                      )}
                      aria-label={tile.type === "num" ? t("games.numberTile", { value: tile.value }) : t("games.operatorTile", { value: tile.op })}
                    >
                      {chip}
                      {tile.type === "num" ? tile.value : tile.op}
                    </button>
                  );
                }),
              )}
            </div>
            <GameControls onUndo={undo} onClear={clearAll} />
          </>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-game-foreground/60">{t("games.targetNote")}</p>
    </DuelShell>
  );
}
