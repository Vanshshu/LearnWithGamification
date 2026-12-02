import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { AdminGuard, adminHead } from "@/components/admin/AdminGuard";
import { CrudResource } from "@/components/admin/CrudResource";
import { LoadingState } from "@/components/ui-states";
import { topicsQuery } from "@/lib/queries";
import { generateQuiz } from "@/lib/ai.functions";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/admin/quizzes")({
  head: adminHead(`Manage quizzes — ${APP_NAME}`, "Create quizzes by hand or with AI, then publish them."),
  component: () => (
    <AdminGuard>
      <QuizzesAdmin />
    </AdminGuard>
  ),
});

const levels = [
  { value: "BEGINNER", label: "Beginner" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "ADVANCED", label: "Advanced" },
];

function QuizzesAdmin() {
  const topics = useQuery(topicsQuery());
  const queryClient = useQueryClient();
  const aiQuiz = useServerFn(generateQuiz);
  const [topicId, setTopicId] = useState("");
  const [busy, setBusy] = useState(false);

  if (topics.isLoading) return <LoadingState />;
  const options = (topics.data ?? []).map((t) => ({ value: t.id, label: `${t.subjects?.name} · ${t.title}` }));
  const names = new Map(options.map((o) => [o.value, o.label]));
  const chosen = topicId || options[0]?.value || "";

  async function generate() {
    setBusy(true);
    try {
      await aiQuiz({ data: { topicId: chosen } });
      toast.success("AI quiz created. Review it in AI review before publishing.");
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI quiz generation failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="Quizzes" />
      <div className="surface-card mb-4 flex flex-wrap items-end gap-2 p-4">
        <label className="flex-1 text-sm font-medium">
          Generate with AI for topic
          <select
            value={chosen}
            onChange={(e) => setTopicId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={generate}
          disabled={busy || !chosen}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {busy ? "Generating…" : "Generate quiz"}
        </button>
      </div>
      <CrudResource
        table="quizzes"
        title="All quizzes"
        rowTitle={(row) => String(row["title"])}
        rowSubtitle={(row) =>
          `${names.get(String(row["topic_id"])) ?? "Topic"} · ${String(row["difficulty"])} · ${String(row["status"])} · ${String(row["source"])}`
        }
        fields={[
          { name: "topic_id", label: "Topic", type: "select", options, defaultValue: options[0]?.value ?? "" },
          { name: "title", label: "Title", type: "text", required: true },
          { name: "difficulty", label: "Difficulty", type: "select", options: levels, defaultValue: "BEGINNER" },
          { name: "time_limit_seconds", label: "Time limit (seconds, 0 = none)", type: "number", defaultValue: 600 },
          { name: "passing_score", label: "Passing score (%)", type: "number", defaultValue: 60 },
          {
            name: "status",
            label: "Status",
            type: "select",
            defaultValue: "PUBLISHED",
            options: ["DRAFT", "PENDING", "PUBLISHED", "REJECTED"].map((s) => ({ value: s, label: s })),
          },
        ]}
      />
    </>
  );
}
