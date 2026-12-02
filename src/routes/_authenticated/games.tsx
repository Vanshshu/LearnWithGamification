import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Flag, Grid3x3, Swords, Timer, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import { difficultyKey } from "@/i18n/difficulty";
import { PageHeader } from "@/components/AppShell";
import { MathCrossGame } from "@/components/games/MathCross";
import { TargetPathGame } from "@/components/games/TargetPath";
import { useProfile } from "@/hooks/useAuth";
import { BOT_MS, makeProblem, type GameLevel, type Problem } from "@/lib/math-game";
import { APP_NAME } from "@/lib/strings";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/games")({
  head: () => ({
    meta: [
      { title: `Maths Games — ${APP_NAME}` },
      { name: "description", content: "Fast mental-maths games: duels, sprints, equation crosswords and target-goal paths." },
      { property: "og:title", content: `Maths Games — ${APP_NAME}` },
      { property: "og:description", content: "Mental-maths duels, sprints and puzzles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GamesPage,
});

type Mode = "duel" | "sprint" | "cross" | "target";
const DURATION = 60;
const LEVELS: GameLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

function GamesPage() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<Mode | null>(null);
  const [level, setLevel] = useState<GameLevel>("BEGINNER");

  if (mode === "cross") return <MathCrossGame level={level} onExit={() => setMode(null)} />;
  if (mode === "target") return <TargetPathGame level={level} onExit={() => setMode(null)} />;
  if (mode) return <Arena mode={mode} level={level} onExit={() => setMode(null)} />;

  return (
    <div>
      <PageHeader title={t("games.title")} description={t("games.subtitle")} />
      <div className="mb-5 flex flex-wrap gap-2">
        {LEVELS.map((l) => (
          <button key={l} type="button" onClick={() => setLevel(l)}
            className={cn("rounded-full border border-border px-4 py-1.5 text-sm font-semibold", level === l && "bg-primary text-primary-foreground")}>
            {t(difficultyKey(l))}
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <ModeCard icon={<Swords className="h-6 w-6" />} title={t("games.duelName")} text={t("games.duelDesc")} onPlay={() => setMode("duel")} />
        <ModeCard icon={<Zap className="h-6 w-6" />} title={t("games.sprintName")} text={t("games.sprintDesc")} onPlay={() => setMode("sprint")} />
        <ModeCard icon={<Grid3x3 className="h-6 w-6" />} title={t("games.crossName")} text={t("games.crossDesc")} onPlay={() => setMode("cross")} />
        <ModeCard icon={<Flag className="h-6 w-6" />} title={t("games.targetName")} text={t("games.targetDesc")} onPlay={() => setMode("target")} />
      </div>
    </div>
  );
}

function ModeCard({ icon, title, text, onPlay }: { icon: React.ReactNode; title: string; text: string; onPlay: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="surface-card flex flex-col gap-3 p-5">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary">{icon}</span>
      <h2 className="text-xl">{title}</h2>
      <p className="text-sm text-muted-foreground">{text}</p>
      <button type="button" onClick={onPlay} className="mt-auto rounded-full bg-[image:var(--gradient-brand)] px-4 py-2 font-semibold text-primary-foreground">
        {t("games.playNow")}
      </button>
    </div>
  );
}

function Arena({ mode, level, onExit }: { mode: Mode; level: GameLevel; onExit: () => void }) {
  const { t } = useTranslation();
  const { data: profile } = useProfile();
  const [problem, setProblem] = useState<Problem>(() => makeProblem(level));
  const [input, setInput] = useState("");
  const [me, setMe] = useState(0);
  const [bot, setBot] = useState(0);
  const [left, setLeft] = useState(DURATION);
  const [flash, setFlash] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const done = left <= 0;
  const bestKey = `sprint-best-${level}`;
  const [best, setBest] = useState(0);

  useEffect(() => { setBest(Number(localStorage.getItem(bestKey) ?? 0)); }, [bestKey]);

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [done]);

  useEffect(() => {
    if (mode !== "duel" || done) return;
    const [lo, hi] = BOT_MS[level];
    const id = setTimeout(() => setBot((b) => b + 1), lo + Math.random() * (hi - lo));
    return () => clearTimeout(id);
  }, [mode, level, bot, done]);

  useEffect(() => {
    if (done && mode === "sprint" && me > best) { localStorage.setItem(bestKey, String(me)); setBest(me); }
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  function onChange(v: string) {
    if (!/^\d*$/.test(v)) return;
    if (Number(v) === problem.answer && v !== "") {
      setMe((m) => m + 1);
      setProblem(makeProblem(level));
      setInput("");
      setFlash(true);
      setTimeout(() => setFlash(false), 150);
    } else setInput(v);
  }

  function restart() {
    setMe(0); setBot(0); setLeft(DURATION); setInput(""); setProblem(makeProblem(level));
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  const name = profile?.full_name || t("games.you");
  const mm = `${Math.floor(Math.max(left, 0) / 60)}:${String(Math.max(left, 0) % 60).padStart(2, "0")}`;

  return (
    <div dir="ltr" className="mx-auto max-w-lg rounded-3xl bg-game p-4 text-game-foreground sm:p-6">
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
        <Player emoji={profile?.avatar_emoji ?? "🙂"} name={name} sub={t("common.levelShort", { level: profile?.level ?? 1 })} score={me} />
        <div className="flex items-center gap-1 pt-2">
          <button type="button" onClick={onExit} aria-label={t("games.back")} className="text-nav-highlight"><ChevronLeft className="h-5 w-5" /></button>
          <span className="inline-flex items-center gap-1 rounded-xl border border-game-grid px-3 py-1.5 font-bold text-nav-highlight">
            <Timer className="h-4 w-4" /> {mm}
          </span>
        </div>
        {mode === "duel" ? (
          <Player emoji="🤖" name={t("games.mathBot")} sub={t(difficultyKey(level))} score={bot} right />
        ) : (
          <Player emoji="🏆" name={t("games.best")} sub={t("games.sprint")} score={best} right />
        )}
      </div>

      <div className="relative mt-6 flex h-80 items-center justify-center rounded-2xl bg-[linear-gradient(var(--game-grid)_1px,transparent_1px),linear-gradient(90deg,var(--game-grid)_1px,transparent_1px)] bg-[size:20%_20%]">
        {done ? (
          <div className="text-center">
            <p className="text-3xl font-bold">
              {mode === "duel" ? (me > bot ? t("games.win") : me === bot ? t("games.draw") : t("games.lose")) : t("games.score", { count: me })}
            </p>
            {mode === "sprint" && me >= best && me > 0 ? <p className="mt-1 text-nav-chip">{t("games.newBest")}</p> : null}
            <div className="mt-4 flex justify-center gap-2">
              <button type="button" onClick={restart} className="rounded-full bg-[image:var(--gradient-brand)] px-5 py-2 font-semibold">{t("games.playAgain")}</button>
              <button type="button" onClick={onExit} className="rounded-full border border-game-grid px-5 py-2 font-semibold">{t("games.back")}</button>
            </div>
          </div>
        ) : (
          <div className={cn("text-right font-mono text-4xl transition-transform", flash && "scale-110 text-success")}>
            <div>{problem.a}</div>
            <div>{problem.op} {problem.b}</div>
            <div className="my-2 border-t-2 border-game-foreground/60" />
            <input ref={inputRef} autoFocus inputMode="numeric" value={input} onChange={(e) => onChange(e.target.value)}
              aria-label={t("games.yourAnswer")} className="w-32 bg-transparent text-right text-nav-highlight outline-none" placeholder="?" />
          </div>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-game-foreground/60">{t("games.funNote")}</p>
    </div>
  );
}

function Player({ emoji, name, sub, score, right }: { emoji: string; name: string; sub: string; score: number; right?: boolean }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", right && "items-end")}>
      <div className={cn("flex min-w-0 items-center gap-2", right && "flex-row-reverse")}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-nav-highlight text-2xl">{emoji}</span>
        <div className={cn("min-w-0", right && "text-right")}>
          <p className="truncate text-sm font-bold">{name}</p>
          <p className="text-xs text-game-foreground/60">{sub}</p>
        </div>
      </div>
      <span className="w-14 rounded-lg border border-game-grid py-1 text-center font-bold">{score}</span>
    </div>
  );
}
