import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bot, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui-states";
import { topicQuery } from "@/lib/queries";
import { generateLesson } from "@/lib/ai.functions";
import { APP_NAME } from "@/lib/strings";
import type { Difficulty } from "@/lib/adaptive";

export const Route = createFileRoute("/_authenticated/topics/$topicId")({
  head: () => ({
    meta: [
      { title: `Topic — ${APP_NAME}` },
      { name: "description", content: "Learning objectives, lessons and quizzes for this topic." },
      { property: "og:title", content: `Topic — ${APP_NAME}` },
      { property: "og:description", content: "Objectives, lessons and quizzes for this topic." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TopicDetail,
});

function TopicDetail() {
  const { topicId } = Route.useParams();
  const navigate = useNavigate();
  const topic = useQuery(topicQuery(topicId));
  const makeLesson = useServerFn(generateLesson);
  const [busy, setBusy] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>("BEGINNER");

  if (topic.isLoading) return <LoadingState />;
  if (topic.error) return <ErrorState message={topic.error.message} onRetry={() => topic.refetch()} />;
  if (!topic.data) return <EmptyState title="Topic not found" />;

  const lessons = (topic.data.learning_contents ?? []).filter((c) => c.status === "PUBLISHED");
  const quizzes = (topic.data.quizzes ?? []).filter((q) => q.status === "PUBLISHED");
  const objectives = (topic.data.learning_objectives ?? []).sort((a, b) => a.sort_order - b.sort_order);

  async function createAiLesson() {
    setBusy(true);
    try {
      const result = await makeLesson({ data: { topicId, difficulty } });
      toast.success("Lesson ready!");
      navigate({ to: "/learn/$contentId", params: { contentId: result.contentId } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The AI tutor is busy. Please try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={topic.data.title}
        description={`${topic.data.subjects?.icon ?? ""} ${topic.data.subjects?.name ?? ""} · ${topic.data.difficulty} · ${topic.data.estimated_minutes} min`}
        right={
          topic.data.subject_id ? (
            <Link
              to="/subjects/$subjectId"
              params={{ subjectId: topic.data.subject_id }}
              className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
            >
              Back to subject
            </Link>
          ) : null
        }
      />

      <div className="surface-card p-5">
        <p className="text-sm text-muted-foreground">{topic.data.description}</p>
        {objectives.length ? (
          <>
            <h2 className="mt-4 text-lg">What you will learn</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {objectives.map((objective) => (
                <li key={objective.id} className="flex gap-2">
                  <span aria-hidden>✅</span>
                  {objective.objective}
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {topic.data.prerequisites?.length ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Good to know first: {topic.data.prerequisites.join(", ")}
          </p>
        ) : null}
      </div>

      <div className="surface-card p-5">
        <h2 className="text-lg">Lessons</h2>
        {lessons.length ? (
          <ul className="mt-3 space-y-2">
            {lessons.map((lesson) => (
              <li key={lesson.id}>
                <Link
                  to="/learn/$contentId"
                  params={{ contentId: lesson.id }}
                  className="flex items-center justify-between rounded-xl bg-secondary/60 p-3 text-sm transition-colors hover:bg-secondary"
                >
                  <span>{lesson.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {lesson.difficulty} · {lesson.estimated_minutes} min
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            No published lesson yet. You can create one with the AI tutor below.
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            className="rounded-xl border border-input bg-card px-3 py-2 text-sm"
            aria-label="Lesson level"
          >
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>
          <button
            type="button"
            onClick={createAiLesson}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" aria-hidden />
            {busy ? "Writing your lesson…" : "Generate a lesson with AI"}
          </button>
        </div>
      </div>

      <div className="surface-card p-5">
        <h2 className="text-lg">Quizzes</h2>
        {quizzes.length ? (
          <ul className="mt-3 space-y-2">
            {quizzes.map((quiz) => (
              <li key={quiz.id}>
                <Link
                  to="/quiz/$quizId"
                  params={{ quizId: quiz.id }}
                  className="flex items-center justify-between rounded-xl bg-secondary/60 p-3 text-sm transition-colors hover:bg-secondary"
                >
                  <span>{quiz.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {quiz.difficulty} · pass {quiz.passing_score}%
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No quiz published for this topic yet.</p>
        )}
      </div>

      <Link
        to="/ai-tutor"
        search={{ topicId }}
        className="surface-card flex items-center gap-3 p-4 text-sm font-semibold"
      >
        <Bot className="h-5 w-5" aria-hidden /> Ask the AI Tutor about {topic.data.title}
      </Link>
    </div>
  );
}
