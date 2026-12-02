import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { AdminGuard, adminHead } from "@/components/admin/AdminGuard";
import { LoadingState } from "@/components/ui-states";
import { useAuth } from "@/hooks/useAuth";
import { topicsQuery } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME } from "@/lib/strings";
import type { Difficulty } from "@/lib/adaptive";

export const Route = createFileRoute("/_authenticated/admin/content/create")({
  head: adminHead(`Create lesson — ${APP_NAME}`, "Write a new lesson in small sections."),
  component: () => (
    <AdminGuard>
      <CreateContent />
    </AdminGuard>
  ),
});

function CreateContent() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const topics = useQuery(topicsQuery());
  const [topicId, setTopicId] = useState("");
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("BEGINNER");
  const [minutes, setMinutes] = useState(10);
  const [sections, setSections] = useState([{ heading: "Introduction", body: "" }]);
  const [keyPoints, setKeyPoints] = useState("");
  const [summary, setSummary] = useState("");
  const [revision, setRevision] = useState("");
  const [busy, setBusy] = useState(false);

  if (topics.isLoading) return <LoadingState />;
  const chosen = topicId || topics.data?.[0]?.id || "";

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const clean = sections.filter((s) => s.heading.trim() && s.body.trim());
    if (!clean.length) { toast.error("Add at least one section with a heading and text."); return; }
    setBusy(true);
    const { error } = await supabase.from("learning_contents").insert({
      topic_id: chosen,
      title: title.trim(),
      difficulty,
      estimated_minutes: minutes,
      sections: clean,
      key_points: keyPoints.split("\n").map((p) => p.trim()).filter(Boolean),
      summary: summary.trim(),
      revision_notes: revision.trim(),
      source: "ADMIN",
      status: "PUBLISHED",
      created_by: user?.id ?? null,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Lesson published.");
    navigate({ to: "/admin/content" });
  }

  const input = "mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm";

  return (
    <>
      <PageHeader title="Create lesson" description="Keep each section short and simple." />
      <form onSubmit={save} className="surface-card space-y-3 p-5">
        <label className="block text-sm font-medium">
          Topic
          <select value={chosen} onChange={(e) => setTopicId(e.target.value)} className={input}>
            {(topics.data ?? []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.subjects?.name} · {t.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Title
          <input required value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Difficulty
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} className={input}>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            Minutes
            <input type="number" min={1} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={input} />
          </label>
        </div>
        {sections.map((section, i) => (
          <div key={i} className="rounded-xl border border-border p-3">
            <input
              value={section.heading}
              onChange={(e) => setSections((prev) => prev.map((s, j) => (j === i ? { ...s, heading: e.target.value } : s)))}
              placeholder="Section heading"
              className={input}
            />
            <textarea
              value={section.body}
              rows={4}
              onChange={(e) => setSections((prev) => prev.map((s, j) => (j === i ? { ...s, body: e.target.value } : s)))}
              placeholder="Section text, examples, practice questions…"
              className={input}
            />
            {sections.length > 1 ? (
              <button
                type="button"
                onClick={() => setSections((prev) => prev.filter((_, j) => j !== i))}
                className="mt-2 text-xs font-semibold text-destructive"
              >
                Remove section
              </button>
            ) : null}
          </div>
        ))}
        <button
          type="button"
          onClick={() => setSections((prev) => [...prev, { heading: "", body: "" }])}
          className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
        >
          Add section
        </button>
        <label className="block text-sm font-medium">
          Key points (one per line)
          <textarea rows={3} value={keyPoints} onChange={(e) => setKeyPoints(e.target.value)} className={input} />
        </label>
        <label className="block text-sm font-medium">
          Summary
          <textarea required rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className={input} />
        </label>
        <label className="block text-sm font-medium">
          Revision notes
          <textarea rows={2} value={revision} onChange={(e) => setRevision(e.target.value)} className={input} />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {busy ? "Saving…" : "Publish lesson"}
        </button>
      </form>
    </>
  );
}
