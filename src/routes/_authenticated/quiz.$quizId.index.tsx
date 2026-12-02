import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Clock } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { ProgressBar } from "@/components/ProgressBar";
import { ErrorState, LoadingState } from "@/components/ui-states";
import { getQuizForAttempt, submitQuiz } from "@/lib/learning.functions";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/quiz/$quizId/")({
  head: () => ({
    meta: [
      { title: `Quiz — ${APP_NAME}` },
      { name: "description", content: "Answer the quiz questions and get instant feedback with explanations." },
      { property: "og:title", content: `Quiz — ${APP_NAME}` },
      { property: "og:description", content: "Take a quiz and check your understanding." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: QuizPage,
});

function QuizPage() {
  const { quizId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const loadQuiz = useServerFn(getQuizForAttempt);
  const send = useServerFn(submitQuiz);

  const quiz = useQuery({
    queryKey: ["quiz-attempt", quizId],
    queryFn: () => loadQuiz({ data: { quizId } }),
    staleTime: Infinity,
    retry: false,
  });

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [elapsed, setElapsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const limit = quiz.data?.quiz.time_limit_seconds ?? 0;
  const remaining = limit ? Math.max(0, limit - elapsed) : 0;
  const questions = useMemo(() => quiz.data?.questions ?? [], [quiz.data]);
  const answeredCount = questions.filter((q) => answers[q.id]).length;

  async function handleSubmit() {
    if (submitting) return;
    setSubmitting(true);
    try {
      const result = await send({
        data: {
          quizId,
          timeTakenSeconds: Math.min(24 * 3600, elapsed),
          answers: questions.map((q) => ({ questionId: q.id, answer: answers[q.id] ?? "" })),
        },
      });
      queryClient.invalidateQueries();
      navigate({ to: "/quiz/$quizId/result", params: { quizId }, search: { attemptId: result.attemptId } });
    } catch {
      toast.error("We couldn't submit your quiz. Your answers are still here — please try again.");
      setSubmitting(false);
    }
  }

  useEffect(() => {
    if (limit && elapsed >= limit && !submitting && quiz.data) {
      toast.message("Time is up — submitting your answers.");
      void handleSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elapsed, limit, quiz.data]);

  if (quiz.isLoading) return <LoadingState label="Loading quiz…" />;
  if (quiz.error || !quiz.data)
    return <ErrorState message="This quiz is not available right now." onRetry={() => quiz.refetch()} />;

  return (
    <div className="space-y-4">
      <PageHeader
        title={quiz.data.quiz.title}
        description={`${quiz.data.subjectName} · ${quiz.data.topicTitle} · pass mark ${quiz.data.quiz.passing_score}%`}
        right={
          limit ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold">
              <Clock className="h-4 w-4" aria-hidden />
              {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
            </span>
          ) : null
        }
      />

      <div>
        <ProgressBar value={(answeredCount / Math.max(1, questions.length)) * 100} />
        <p className="mt-1 text-xs text-muted-foreground">
          {answeredCount} of {questions.length} answered
        </p>
      </div>

      <ol className="space-y-3">
        {questions.map((question, qIndex) => (
          <li key={question.id} className="surface-card p-5">
            <p className="font-semibold">
              {qIndex + 1}. {question.prompt}
            </p>
            <div className="mt-3 space-y-2">
              {question.question_type === "SHORT_ANSWER" ? (
                <input
                  value={answers[question.id] ?? ""}
                  onChange={(e) => setAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))}
                  className="w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
                  placeholder="Type your answer"
                />
              ) : (
                (question.question_type === "TRUE_FALSE" ? ["True", "False"] : question.options).map((option) => (
                  <label
                    key={option}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${
                      answers[question.id] === option ? "border-primary bg-secondary" : "border-border"
                    }`}
                  >
                    <input
                      type="radio"
                      name={question.id}
                      value={option}
                      checked={answers[question.id] === option}
                      onChange={() => setAnswers((prev) => ({ ...prev, [question.id]: option }))}
                      className="h-4 w-4"
                    />
                    {option}
                  </label>
                ))
              )}
            </div>
          </li>
        ))}
      </ol>

      <button
        type="button"
        onClick={handleSubmit}
        disabled={submitting}
        className="w-full rounded-full bg-primary py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
      >
        {submitting ? "Checking your answers…" : "Submit quiz"}
      </button>
      <p className="text-center text-xs text-muted-foreground">
        Answers are checked on the server after you submit — nothing is revealed before that.
      </p>
    </div>
  );
}
