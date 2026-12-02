import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PageHeader } from "@/components/AppShell";
import { ProgressBar } from "@/components/ProgressBar";
import { ErrorState, LoadingState } from "@/components/ui-states";
import { getAttemptResult } from "@/lib/learning.functions";
import { APP_NAME } from "@/lib/strings";

const searchSchema = z.object({ attemptId: z.string().uuid() });

export const Route = createFileRoute("/_authenticated/quiz/$quizId/result")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: `Quiz result — ${APP_NAME}` },
      { name: "description", content: "Your score, correct answers, explanations and what to do next." },
      { property: "og:title", content: `Quiz result — ${APP_NAME}` },
      { property: "og:description", content: "See your score and explanations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: QuizResultPage,
});

function QuizResultPage() {
  const { attemptId } = Route.useSearch();
  const load = useServerFn(getAttemptResult);
  const result = useQuery({
    queryKey: ["attempt-result", attemptId],
    queryFn: () => load({ data: { attemptId } }),
    retry: false,
  });

  if (result.isLoading) return <LoadingState label="Loading your result…" />;
  if (result.error || !result.data)
    return <ErrorState message="We couldn't load this result." onRetry={() => result.refetch()} />;

  const data = result.data;
  const minutes = Math.floor(data.timeTakenSeconds / 60);
  const seconds = data.timeTakenSeconds % 60;

  return (
    <div className="space-y-4">
      <PageHeader title={data.passed ? "Well done! 🎉" : "Good try — keep going 💪"} description={data.quizTitle} />

      <div className="surface-card p-5 text-center">
        <p className="text-5xl font-bold">{Math.round(data.score)}%</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {data.correctCount} of {data.total} correct · pass mark {data.passingScore}% · time {minutes}m {seconds}s
        </p>
        <div className="mx-auto mt-4 max-w-md">
          <ProgressBar value={data.score} />
        </div>
      </div>

      <div className="surface-card p-5">
        <h2 className="text-lg">What to do next</h2>
        <p className="mt-1 font-semibold">{data.decision.action}</p>
        <p className="text-sm text-muted-foreground">{data.decision.reason}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {data.topicId ? (
            <Link
              to="/topics/$topicId"
              params={{ topicId: data.topicId }}
              className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
            >
              Back to {data.topicTitle || "topic"}
            </Link>
          ) : null}
          <Link to="/recommendations" className="rounded-full border border-border px-5 py-2 text-sm font-semibold">
            See all suggestions
          </Link>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg">Review your answers</h2>
        {data.review.map((item, index) => (
          <div key={item.questionId} className="surface-card p-5">
            <p className="font-semibold">
              {index + 1}. {item.prompt}
            </p>
            <p className={`mt-2 text-sm ${item.isCorrect ? "text-primary" : "text-destructive"}`}>
              {item.isCorrect ? "✅ Correct" : "❌ Incorrect"} · your answer: {item.userAnswer || "(blank)"}
            </p>
            {!item.isCorrect ? (
              <p className="mt-1 text-sm">
                Correct answer: <strong>{item.correctAnswer}</strong>
              </p>
            ) : null}
            {item.explanation ? (
              <p className="mt-2 rounded-xl bg-secondary/60 p-3 text-sm text-muted-foreground">{item.explanation}</p>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
