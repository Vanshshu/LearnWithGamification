import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { AdminGuard, adminHead } from "@/components/admin/AdminGuard";
import { CrudResource } from "@/components/admin/CrudResource";
import { EmptyState, LoadingState } from "@/components/ui-states";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/admin/questions")({
  head: adminHead(`Manage questions — ${APP_NAME}`, "Add multiple-choice, true/false and short-answer questions."),
  component: () => (
    <AdminGuard>
      <QuestionsAdmin />
    </AdminGuard>
  ),
});

function QuestionsAdmin() {
  const [quizId, setQuizId] = useState("");
  const quizzes = useQuery({
    queryKey: ["admin", "quizzes", "list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("quizzes").select("id, title, status").order("created_at");
      if (error) throw error;
      return data;
    },
  });

  if (quizzes.isLoading) return <LoadingState />;
  if (!quizzes.data?.length) return <EmptyState title="Create a quiz first" />;
  const chosen = quizId || quizzes.data[0]!.id;

  return (
    <>
      <PageHeader title="Questions" description="For MCQ, list options separated by commas. The correct answer must match one option exactly." />
      <label className="mb-4 block text-sm font-medium">
        Quiz
        <select
          value={chosen}
          onChange={(e) => setQuizId(e.target.value)}
          className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
        >
          {quizzes.data.map((q) => (
            <option key={q.id} value={q.id}>
              {q.title} ({q.status})
            </option>
          ))}
        </select>
      </label>
      <CrudResource
        key={chosen}
        table="questions"
        title="Questions in this quiz"
        orderBy="sort_order"
        filter={{ column: "quiz_id", value: chosen }}
        fixedValues={{ quiz_id: chosen }}
        rowTitle={(row) => String(row["prompt"])}
        rowSubtitle={(row) => `${String(row["question_type"])} · answer: ${String(row["correct_answer"])}`}
        fields={[
          { name: "prompt", label: "Question", type: "textarea", required: true },
          {
            name: "question_type",
            label: "Type",
            type: "select",
            defaultValue: "MCQ",
            options: [
              { value: "MCQ", label: "Multiple choice" },
              { value: "TRUE_FALSE", label: "True / False" },
              { value: "SHORT_ANSWER", label: "Short answer" },
            ],
          },
          { name: "options", label: "Options (comma separated, MCQ only)", type: "list" },
          { name: "correct_answer", label: "Correct answer", type: "text", required: true },
          { name: "explanation", label: "Explanation", type: "textarea" },
          { name: "points", label: "Points", type: "number", defaultValue: 1 },
          { name: "sort_order", label: "Order", type: "number", defaultValue: 1 },
        ]}
      />
    </>
  );
}
