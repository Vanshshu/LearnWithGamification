import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bot, CheckCircle2, Target } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { ProgressBar } from "@/components/ProgressBar";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui-states";
import { contentQuery } from "@/lib/queries";
import { completeLesson } from "@/lib/learning.functions";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/learn/$contentId")({
  head: () => ({
    meta: [
      { title: `Lesson — ${APP_NAME}` },
      { name: "description", content: "A short lesson split into small sections, with a summary and key points." },
      { property: "og:title", content: `Lesson — ${APP_NAME}` },
      { property: "og:description", content: "Read a short, simple lesson section by section." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LessonReader,
});

type Section = { heading: string; body: string };

function LessonReader() {
  const { contentId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const lesson = useQuery(contentQuery(contentId));
  const markComplete = useServerFn(completeLesson);
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    setIndex(0);
    startedAt.current = Date.now();
  }, [contentId]);

  if (lesson.isLoading) return <LoadingState />;
  if (lesson.error) return <ErrorState message={lesson.error.message} onRetry={() => lesson.refetch()} />;
  if (!lesson.data) return <EmptyState title="Lesson not found" />;

  const sections = (lesson.data.sections as unknown as Section[]) ?? [];
  const total = sections.length || 1;
  const section = sections[index];
  const topicId = lesson.data.topic_id;

  async function finish() {
    setSaving(true);
    try {
      const seconds = Math.min(4 * 3600, Math.round((Date.now() - startedAt.current) / 1000));
      const result = await markComplete({ data: { topicId, secondsSpent: seconds } });
      setDone(true);
      toast.success(`Lesson complete! +${result.xpEarned} XP`);
      if (result.badges?.length) toast.success(`New badge: ${result.badges.map((b) => b.name).join(", ")}`);
      queryClient.invalidateQueries();
    } catch {
      toast.error("We couldn't save your progress. Please check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={lesson.data.title}
        description={`${lesson.data.topics?.subjects?.name ?? ""} · ${lesson.data.topics?.title ?? ""} · ${lesson.data.difficulty}`}
        right={
          <Link
            to="/topics/$topicId"
            params={{ topicId }}
            className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
          >
            Back to topic
          </Link>
        }
      />

      <div>
        <ProgressBar value={((index + 1) / total) * 100} />
        <p className="mt-1 text-xs text-muted-foreground">
          Section {index + 1} of {total} · about {lesson.data.estimated_minutes} min in total
        </p>
      </div>

      <article className="surface-card p-5">
        {section ? (
          <>
            <h2 className="text-xl">{section.heading}</h2>
            <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
              {section.body.split("\n").filter(Boolean).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">This lesson has no sections yet.</p>
        )}
      </article>

      {index === total - 1 ? (
        <div className="surface-card p-5">
          <h2 className="text-lg">Key points</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {(lesson.data.key_points ?? []).map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <h3 className="mt-4 text-lg">Summary</h3>
          <p className="mt-1 text-sm">{lesson.data.summary}</p>
          {lesson.data.revision_notes ? (
            <>
              <h3 className="mt-4 text-lg">Quick revision</h3>
              <p className="mt-1 text-sm text-muted-foreground">{lesson.data.revision_notes}</p>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
          className="rounded-full border border-border px-5 py-2 text-sm font-semibold disabled:opacity-50"
        >
          Previous
        </button>
        <button
          type="button"
          onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
          disabled={index >= total - 1}
          className="rounded-full border border-border px-5 py-2 text-sm font-semibold disabled:opacity-50"
        >
          Next
        </button>
        <button
          type="button"
          onClick={finish}
          disabled={saving || done}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden />
          {done ? "Completed" : saving ? "Saving…" : "Mark as complete"}
        </button>
        <button
          type="button"
          onClick={() => navigate({ to: "/ai-tutor", search: { topicId } })}
          className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2 text-sm font-semibold"
        >
          <Bot className="h-4 w-4" aria-hidden /> Ask AI Tutor
        </button>
        <Link
          to="/topics/$topicId"
          params={{ topicId }}
          className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2 text-sm font-semibold"
        >
          <Target className="h-4 w-4" aria-hidden /> Practise this topic
        </Link>
      </div>
    </div>
  );
}
