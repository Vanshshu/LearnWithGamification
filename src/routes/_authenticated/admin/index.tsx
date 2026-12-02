import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { AdminGuard, adminHead } from "@/components/admin/AdminGuard";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/admin/")({
  head: adminHead(`Admin overview — ${APP_NAME}`, "Manage subjects, topics, content, quizzes and rewards."),
  component: () => (
    <AdminGuard>
      <AdminOverview />
    </AdminGuard>
  ),
});

async function countOf(table: string) {
  const client = supabase as unknown as {
    from: (t: string) => { select: (s: string, o: { count: "exact"; head: true }) => Promise<{ count: number | null }> };
  };
  const { count } = await client.from(table).select("id", { count: "exact", head: true });
  return count ?? 0;
}

function AdminOverview() {
  const stats = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => ({
      subjects: await countOf("subjects"),
      topics: await countOf("topics"),
      contents: await countOf("learning_contents"),
      quizzes: await countOf("quizzes"),
      questions: await countOf("questions"),
      learners: await countOf("profiles"),
    }),
  });

  const tiles = [
    { label: "Subjects", value: stats.data?.subjects, to: "/admin/subjects" },
    { label: "Topics", value: stats.data?.topics, to: "/admin/topics" },
    { label: "Learning content", value: stats.data?.contents, to: "/admin/content" },
    { label: "Quizzes", value: stats.data?.quizzes, to: "/admin/quizzes" },
    { label: "Questions", value: stats.data?.questions, to: "/admin/questions" },
    { label: "Learners", value: stats.data?.learners, to: "/admin/analytics" },
  ] as const;

  return (
    <div>
      <PageHeader title="Admin" description="Manage everything learners see on the platform." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((tile) => (
          <Link key={tile.label} to={tile.to} className="surface-card p-5">
            <p className="text-sm text-muted-foreground">{tile.label}</p>
            <p className="text-3xl font-bold">{tile.value ?? "–"}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
