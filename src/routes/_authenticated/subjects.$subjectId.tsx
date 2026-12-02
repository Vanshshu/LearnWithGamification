import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { ProgressBar } from "@/components/ProgressBar";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui-states";
import { useAuth } from "@/hooks/useAuth";
import { progressQuery, subjectQuery } from "@/lib/queries";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/subjects/$subjectId")({
  head: () => ({
    meta: [
      { title: `Subject topics — ${APP_NAME}` },
      { name: "description", content: "All topics in this subject, with your mastery for each one." },
      { property: "og:title", content: `Subject topics — ${APP_NAME}` },
      { property: "og:description", content: "Topics and mastery in this subject." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SubjectDetail,
});

function SubjectDetail() {
  const { subjectId } = Route.useParams();
  const { user } = useAuth();
  const subject = useQuery(subjectQuery(subjectId));
  const progress = useQuery(progressQuery(user?.id));

  if (subject.isLoading) return <LoadingState />;
  if (subject.error) return <ErrorState message={subject.error.message} onRetry={() => subject.refetch()} />;
  if (!subject.data) return <EmptyState title="Subject not found" />;

  const topics = (subject.data.topics ?? [])
    .filter((topic) => topic.is_published)
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div>
      <PageHeader
        title={`${subject.data.icon} ${subject.data.name}`}
        description={subject.data.description}
        right={
          <div className="flex gap-2">
          {subject.data.name === "Mathematics" ? (
            <Link to="/games" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
              🎮 Play maths games
            </Link>
          ) : null}
          <Link to="/subjects" className="rounded-full border border-border px-4 py-2 text-sm font-semibold">
            All subjects
          </Link>
          </div>
        }
      />
      {topics.length === 0 ? (
        <EmptyState title="No topics yet" description="Topics for this subject will appear here once published." />
      ) : (
        <ul className="space-y-3">
          {topics.map((topic) => {
            const row = (progress.data ?? []).find((p) => p.topic_id === topic.id);
            const mastery = Math.round(Number(row?.mastery ?? 0) * 100);
            const quiz = ((topic as { quizzes?: { id: string; status: string }[] }).quizzes ?? []).find(
              (q) => q.status === "PUBLISHED",
            );
            return (
              <li key={topic.id} className="surface-card p-4">
                <Link to="/topics/$topicId" params={{ topicId: topic.id }} className="block">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg">{topic.title}</h2>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">
                      {topic.difficulty} · {topic.estimated_minutes} min
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{topic.description}</p>
                  <div className="mt-3">
                    <ProgressBar value={mastery} />
                    <p className="mt-1 text-xs text-muted-foreground">
                      {row ? `Mastery ${mastery}%` : "Not started yet"}
                    </p>
                  </div>
                </Link>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    to="/topics/$topicId"
                    params={{ topicId: topic.id }}
                    className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
                  >
                    Learn
                  </Link>
                  {quiz ? (
                    <Link
                      to="/quiz/$quizId"
                      params={{ quizId: quiz.id }}
                      className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                    >
                      Play quiz
                    </Link>
                  ) : (
                    <span className="px-2 py-2 text-xs text-muted-foreground">Quiz coming soon</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
