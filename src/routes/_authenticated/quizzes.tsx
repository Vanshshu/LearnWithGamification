import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Gamepad2, Timer } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui-states";
import { allQuizzesQuery } from "@/lib/queries";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/quizzes")({
  head: () => ({
    meta: [
      { title: `Quizzes — ${APP_NAME}` },
      { name: "description", content: "Play quizzes in every subject and earn XP, coins and badges." },
      { property: "og:title", content: `Quizzes — ${APP_NAME}` },
      { property: "og:description", content: "Play quizzes in every subject and earn XP." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: QuizzesPage,
});

type QuizRow = {
  id: string;
  title: string;
  difficulty: string;
  passing_score: number;
  time_limit_seconds: number;
  topics: { id: string; title: string; subjects: { id: string; name: string; icon: string; sort_order: number } };
};

function QuizzesPage() {
  const quizzes = useQuery(allQuizzesQuery());
  const [level, setLevel] = useState("ALL");

  if (quizzes.isLoading) return <LoadingState />;
  if (quizzes.error) return <ErrorState message={quizzes.error.message} onRetry={() => quizzes.refetch()} />;

  const rows = (quizzes.data ?? []) as unknown as QuizRow[];
  if (rows.length === 0) return <EmptyState title="No quizzes yet" description="Quizzes will appear here once published." />;

  // Group quizzes by subject
  const groups = new Map<string, { name: string; icon: string; order: number; items: QuizRow[] }>();
  for (const q of rows.filter((r) => level === "ALL" || r.difficulty === level)) {
    const s = q.topics.subjects;
    const g = groups.get(s.id) ?? { name: s.name, icon: s.icon, order: s.sort_order, items: [] };
    g.items.push(q);
    groups.set(s.id, g);
  }
  const sorted = [...groups.values()].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6">
      <PageHeader title="Quizzes" description="Pick a quiz, answer the questions and earn XP. Score 90% or more for a bonus!" />
      <div className="flex flex-wrap gap-2">
        {["ALL", "BEGINNER", "INTERMEDIATE", "ADVANCED"].map((l) => (
          <button key={l} type="button" onClick={() => setLevel(l)}
            className={`rounded-full border border-border px-4 py-1.5 text-sm font-semibold ${level === l ? "bg-primary text-primary-foreground" : ""}`}>
            {l === "ALL" ? "All levels" : l.charAt(0) + l.slice(1).toLowerCase()}
          </button>
        ))}
      </div>
      {sorted.map((group) => (
        <section key={group.name}>
          <h2 className="mb-3 text-lg">
            {group.icon} {group.name}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {group.items.map((quiz) => (
              <li key={quiz.id} className="surface-card flex flex-col gap-3 p-4">
                <div>
                  <h3 className="font-semibold">{quiz.title}</h3>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="rounded-full bg-secondary px-2 py-0.5 font-semibold">{quiz.difficulty}</span>
                    <span className="inline-flex items-center gap-1">
                      <Timer className="h-3 w-3" aria-hidden /> {Math.round(quiz.time_limit_seconds / 60)} min
                    </span>
                    <span>Pass {quiz.passing_score}%</span>
                  </p>
                </div>
                <Link
                  to="/quiz/$quizId"
                  params={{ quizId: quiz.id }}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                  <Gamepad2 className="h-4 w-4" aria-hidden /> Play quiz
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
