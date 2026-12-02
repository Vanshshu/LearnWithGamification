import { ChevronLeft, Timer } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

/** Shared chrome for the duel mini-games: you vs MathBot with a countdown. */
export function DuelShell({
  left,
  me,
  bot,
  meEmoji,
  meName,
  meSub,
  botEmoji = "🤖",
  botName,
  botSub,
  onExit,
  flash,
  children,
}: {
  left: number;
  me: number;
  bot: number;
  meEmoji: string;
  meName: string;
  meSub: string;
  botEmoji?: string;
  botName?: string;
  botSub: string;
  onExit: () => void;
  flash: "ok" | "bad" | null;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const mm = `${Math.floor(Math.max(left, 0) / 60)}:${String(Math.max(left, 0) % 60).padStart(2, "0")}`;
  return (
    <div
      dir="ltr"
      className={cn(
        "mx-auto max-w-lg rounded-3xl bg-game p-4 text-game-foreground sm:p-6",
        flash === "ok" && "ring-2 ring-success",
        flash === "bad" && "ring-2 ring-destructive",
      )}
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
        <Player emoji={meEmoji} name={meName} sub={meSub} score={me} />
        <div className="flex items-center gap-1 pt-2">
          <button type="button" onClick={onExit} aria-label={t("games.back")} className="text-nav-highlight">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="inline-flex items-center gap-1 rounded-xl border border-game-grid px-3 py-1.5 font-bold text-nav-highlight">
            <Timer className="h-4 w-4" /> {mm}
          </span>
        </div>
        <Player emoji={botEmoji} name={botName ?? t("games.mathBot")} sub={botSub} score={bot} right />
      </div>
      {children}
    </div>
  );
}

export function Player({ emoji, name, sub, score, right }: { emoji: string; name: string; sub: string; score: number; right?: boolean }) {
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

export function DuelEnd({
  title,
  subtitle,
  onRestart,
  onExit,
}: {
  title: string;
  subtitle?: string;
  onRestart: () => void;
  onExit: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="text-center">
      <p className="text-3xl font-bold">{title}</p>
      {subtitle ? <p className="mt-1 text-nav-chip">{subtitle}</p> : null}
      <div className="mt-4 flex justify-center gap-2">
        <button type="button" onClick={onRestart} className="rounded-full bg-[image:var(--gradient-brand)] px-5 py-2 font-semibold">
          {t("games.playAgain")}
        </button>
        <button type="button" onClick={onExit} className="rounded-full border border-game-grid px-5 py-2 font-semibold">
          {t("games.back")}
        </button>
      </div>
    </div>
  );
}

export function GameControls({
  onUndo,
  onClear,
  onRedo,
}: {
  onUndo: () => void;
  onClear: () => void;
  onRedo?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="mt-6 flex items-center justify-center gap-3">
      <button type="button" onClick={onUndo} aria-label={t("games.undo")} className="rounded-xl border border-game-grid p-3 text-game-foreground/80">
        <UndoIcon />
      </button>
      <button type="button" onClick={onClear} className="rounded-xl border border-game-grid px-8 py-3 font-bold tracking-wide text-game-foreground/80">
        {t("games.clear")}
      </button>
      {onRedo ? (
        <button type="button" onClick={onRedo} aria-label={t("games.redo")} className="rounded-xl border border-game-grid p-3 text-game-foreground/80">
          <RedoIcon />
        </button>
      ) : null}
    </div>
  );
}

function UndoIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="M9 14 4 9l5-5" />
      <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
    </svg>
  );
}

function RedoIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <path d="m15 14 5-5-5-5" />
      <path d="M20 9H10a6 6 0 0 0 0 12h3" />
    </svg>
  );
}
