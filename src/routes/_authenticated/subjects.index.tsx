import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { ProgressBar } from "@/components/ProgressBar";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui-states";
import { useAuth } from "@/hooks/useAuth";
import { progressQuery, subjectsQuery, topicsQuery } from "@/lib/queries";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/subjects/")({
  head: () => ({
    meta: [
      { title: `Subjects — ${APP_NAME}` },
      { name: "description", content: "Browse every subject and pick a topic to learn next." },
      { property: "og:title", content: `Subjects — ${APP_NAME}` },
      { property: "og:description", content: "Browse subjects and topics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SubjectsPage,
});

function SubjectsPage() {
  const { user } = useAuth();
  const subjects = useQuery(subjectsQuery());
  const topics = useQuery(topicsQuery());
  const progress = useQuery(progressQuery(user?.id));

  if (subjects.isLoading) return <LoadingState />;
  if (subjects.error) return <ErrorState message={subjects.error.message} onRetry={() => subjects.refetch()} />;
  if (!subjects.data?.length)
    return <EmptyState title="No subjects yet" description="An admin has not published any subjects." />;

  return (
    <div>
      <PageHeader title="Subjects" description="Choose a subject to see its topics." />
      <div className="grid gap-4 sm:grid-cols-2">
        {subjects.data.map((subject) => {
          const subjectTopics = (topics.data ?? []).filter((topic) => topic.subject_id === subject.id);
          const rows = (progress.data ?? []).filter((row) => row.topics?.subject_id === subject.id);
          const percent = subjectTopics.length
            ? Math.round((rows.reduce((sum, row) => sum + Number(row.mastery), 0) / subjectTopics.length) * 100)
            : 0;
          return (
            <Link
              key={subject.id}
              to="/subjects/$subjectId"
              params={{ subjectId: subject.id }}
              className="surface-card p-5 transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-start gap-3">
                <span className="text-3xl" aria-hidden>
                  {subject.icon}
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg">{subject.name}</h2>
                  <p className="text-sm text-muted-foreground">{subject.description}</p>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {subjectTopics.length} topics · {percent}% mastered
              </p>
              <div className="mt-2">
                <ProgressBar value={percent} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
