import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader, StatTile } from "@/components/AppShell";
import { ProgressBar } from "@/components/ProgressBar";
import { BookOpen, Clock, Target, TrendingUp } from "lucide-react";
import { EmptyState, LoadingState } from "@/components/ui-states";
import { useAuth, useProfile } from "@/hooks/useAuth";
import { attemptsQuery, progressQuery } from "@/lib/queries";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/progress")({
  head: () => ({
    meta: [
      { title: `My progress — ${APP_NAME}` },
      { name: "description", content: "Lessons finished, quiz scores, accuracy, time spent and topic mastery." },
      { property: "og:title", content: `My progress — ${APP_NAME}` },
      { property: "og:description", content: "Track your learning progress over time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProgressPage,
});

function ProgressPage() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const progress = useQuery(progressQuery(user?.id));
  const attempts = useQuery(attemptsQuery(user?.id, 10));

  if (progress.isLoading) return <LoadingState />;

  const rows = progress.data ?? [];
  const lessons = rows.reduce((sum, row) => sum + row.lessons_completed, 0);
  const quizzes = rows.reduce((sum, row) => sum + row.quizzes_taken, 0);
  const minutes = Math.round(rows.reduce((sum, row) => sum + row.time_spent_seconds, 0) / 60);
  const accuracy = rows.length
    ? Math.round(rows.reduce((sum, row) => sum + Number(row.best_score), 0) / rows.length)
    : 0;

  const scoreSeries = [...(attempts.data ?? [])]
    .reverse()
    .map((attempt, index) => ({ name: `#${index + 1}`, score: Math.round(Number(attempt.score)) }));

  const masterySeries = rows.slice(0, 8).map((row) => ({
    name: (row.topics?.title ?? "Topic").slice(0, 12),
    mastery: Math.round(Number(row.mastery) * 100),
  }));

  return (
    <div className="space-y-5">
      <PageHeader title="My progress" description="Everything you have learned so far, in one place." />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile icon={<BookOpen className="h-5 w-5" />} label="Lessons completed" value={lessons} />
        <StatTile icon={<Target className="h-5 w-5" />} label="Quizzes taken" value={quizzes} />
        <StatTile icon={<TrendingUp className="h-5 w-5" />} label="Average best score" value={`${accuracy}%`} />
        <StatTile icon={<Clock className="h-5 w-5" />} label="Time spent" value={`${minutes} min`} />
      </div>

      <div className="surface-card p-5">
        <p className="text-sm text-muted-foreground">
          Current level {profile?.level ?? 1} · {profile?.xp ?? 0} XP · working at{" "}
          {profile?.current_difficulty ?? "BEGINNER"} level
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No progress yet"
          description="Start a lesson or a quiz and your progress will appear here."
          action={
            <Link
              to="/subjects"
              className="mt-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
            >
              Browse subjects
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="surface-card p-5">
              <h2 className="text-lg">Recent quiz scores</h2>
              <div className="mt-3 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={scoreSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" fontSize={12} />
                    <YAxis domain={[0, 100]} fontSize={12} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface-card p-5">
              <h2 className="text-lg">Topic mastery</h2>
              <div className="mt-3 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={masterySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis domain={[0, 100]} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="mastery" fill="var(--primary)" radius={6} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="surface-card p-5">
            <h2 className="text-lg">Topic by topic</h2>
            <ul className="mt-3 space-y-3">
              {rows.map((row) => (
                <li key={row.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <Link to="/topics/$topicId" params={{ topicId: row.topic_id }} className="font-semibold">
                      {row.topics?.subjects?.icon} {row.topics?.title}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {row.lessons_completed} lessons · {row.quizzes_taken} quizzes · best{" "}
                      {Math.round(Number(row.best_score))}% · {row.current_difficulty}
                    </span>
                  </div>
                  <div className="mt-1">
                    <ProgressBar value={Number(row.mastery) * 100} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
