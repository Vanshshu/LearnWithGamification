import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useProfile } from "@/hooks/useAuth";
import { difficultyKey } from "@/i18n/difficulty";
import { makeCrossPuzzle, type CrossPuzzle } from "@/lib/math-cross";
import type { GameLevel } from "@/lib/math-game";
import { cn } from "@/lib/utils";
import { DuelEnd, DuelShell, GameControls } from "./DuelShell";

const DURATION = 120;
/** How long the bot needs per puzzle, in ms. */
const BOT_MS: Record<GameLevel, [number, number]> = {
  BEGINNER: [6000, 11000],
  INTERMEDIATE: [4500, 9000],
  ADVANCED: [3000, 7000],
};

type Fills = [number | null, number | null];

export function MathCrossGame({ level, onExit }: { level: GameLevel; onExit: () => void }) {
  const { t } = useTranslation();
  const { data: profile } = useProfile();
  const [puzzle, setPuzzle] = useState<CrossPuzzle>(() => makeCrossPuzzle(level));
  const [fills, setFills] = useState<Fills>([null, null]);
  const [selected, setSelected] = useState(0);
  const [history, setHistory] = useState<Fills[]>([]);
  const [future, setFuture] = useState<Fills[]>([]);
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
    setPuzzle(makeCrossPuzzle(level));
    setFills([null, null]);
    setSelected(0);
    setHistory([]);
    setFuture([]);
  }

  function place(value: number) {
    if (flash) return;
    const idx = fills[selected] === null ? selected : fills[0] === null ? 0 : fills[1] === null ? 1 : -1;
    if (idx === -1) return;
    const next: Fills = [...fills];
    next[idx] = value;
    setHistory((h) => [...h, fills]);
    setFuture([]);
    setFills(next);
    const other = idx === 0 ? 1 : 0;
    if (next[other] !== null) {
      const solved = next[0] === puzzle.answers[0] && next[1] === puzzle.answers[1];
      setFlash(solved ? "ok" : "bad");
      if (solved) setMe((m) => m + 1);
      setTimeout(() => {
        setFlash(null);
        if (solved) nextPuzzle();
        else setFills([null, null]);
      }, 600);
    } else {
      setSelected(other);
    }
  }

  function undo() {
    if (flash || history.length === 0) return;
    const prev = history[history.length - 1]!;
    setFuture((f) => [...f, fills]);
    setFills(prev);
    setHistory((h) => h.slice(0, -1));
  }

  function redo() {
    if (flash || future.length === 0) return;
    const next = future[future.length - 1]!;
    setHistory((h) => [...h, fills]);
    setFills(next);
    setFuture((f) => f.slice(0, -1));
  }

  function clearAll() {
    if (flash || (fills[0] === null && fills[1] === null)) return;
    setHistory((h) => [...h, fills]);
    setFuture([]);
    setFills([null, null]);
  }

  function restart() {
    setMe(0);
    setBot(0);
    setLeft(DURATION);
    nextPuzzle();
  }

  const tileBase = "flex h-11 w-11 items-center justify-center rounded-lg text-lg font-bold sm:h-12 sm:w-12";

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
      <div className="relative mt-6 flex min-h-[340px] flex-col items-center justify-center">
        {done ? (
          <DuelEnd
            title={me > bot ? t("games.win") : me === bot ? t("games.draw") : t("games.lose")}
            onRestart={restart}
            onExit={onExit}
          />
        ) : (
          <>
            <div className="grid grid-cols-5 gap-1.5">
              {puzzle.rows.map((row, r) =>
                row.map((tile, c) => {
                  const key = `${r}-${c}`;
                  const blankIndex = r === 0 && c === 0 ? 0 : r === 2 && c === 2 ? 1 : -1;
                  if (tile.kind === "empty") return <span key={key} />;
                  if (tile.kind === "blank") {
                    const value = blankIndex === 0 || blankIndex === 1 ? fills[blankIndex] : null;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => blankIndex >= 0 && setSelected(blankIndex)}
                        className={cn(
                          tileBase,
                          value !== null ? "bg-game-tile text-game-tile-foreground" : "bg-game-tile-empty",
                          blankIndex === selected && value === null && "ring-2 ring-game-cream",
                        )}
                        aria-label={t("games.blankTile", { index: blankIndex + 1 })}
                      >
                        {value ?? ""}
                      </button>
                    );
                  }
                  return (
                    <span key={key} className={cn(tileBase, "bg-game-tile text-game-tile-foreground")}>
                      {tile.kind === "num" ? tile.value : tile.op}
                    </span>
                  );
                }),
              )}
            </div>
            <GameControls onUndo={undo} onClear={clearAll} onRedo={redo} />
            <div className="mt-5 flex gap-4">
              {puzzle.choices.map((value, i) => (
                <button
                  key={`${value}-${i}`}
                  type="button"
                  onClick={() => place(value)}
                  className="h-16 w-16 rounded-2xl bg-game-cream text-2xl font-bold text-game-tile-foreground shadow-[0_4px_0_0_var(--game-tile)]"
                  aria-label={t("games.useNumber", { value })}
                >
                  {value}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-game-foreground/60">{t("games.crossNote")}</p>
    </DuelShell>
  );
}
