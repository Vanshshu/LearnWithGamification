import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, StatTile } from "@/components/AppShell";
import { AdminGuard, adminHead } from "@/components/admin/AdminGuard";
import { LoadingState } from "@/components/ui-states";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME } from "@/lib/strings";
import { BookOpen, Target, TrendingUp, Users } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/analytics")({
  head: adminHead(`Learner analytics — ${APP_NAME}`, "Platform-wide learning activity and quiz performance."),
  component: () => (
    <AdminGuard>
      <Analytics />
    </AdminGuard>
  ),
});

function Analytics() {
  const stats = useQuery({
    queryKey: ["admin", "analytics"],
    queryFn: async () => {
      const [profiles, attempts, progress] = await Promise.all([
        supabase.from("profiles").select("id, xp, level"),
        supabase.from("quiz_attempts").select("score, passed, topics(title)").limit(1000),
        supabase.from("progress").select("lessons_completed"),
      ]);
      if (profiles.error) throw profiles.error;
      if (attempts.error) throw attempts.error;
      if (progress.error) throw progress.error;
      return { profiles: profiles.data, attempts: attempts.data, progress: progress.data };
    },
  });

  if (stats.isLoading || !stats.data) return <LoadingState />;
  const { profiles, attempts, progress } = stats.data;
  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + Number(a.score), 0) / attempts.length) : 0;
  const lessons = progress.reduce((s, p) => s + p.lessons_completed, 0);

  const byTopic = new Map<string, { total: number; count: number }>();
  for (const a of attempts) {
    const key = a.topics?.title ?? "Other";
    const entry = byTopic.get(key) ?? { total: 0, count: 0 };
    entry.total += Number(a.score);
    entry.count += 1;
    byTopic.set(key, entry);
  }
  const chart = [...byTopic.entries()].map(([name, v]) => ({ name: name.slice(0, 14), avg: Math.round(v.total / v.count) }));

  return (
    <>
      <PageHeader title="Learner analytics" description="Aggregated activity across all learners." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile icon={<Users className="h-5 w-5" />} label="Learners" value={profiles.length} />
        <StatTile icon={<BookOpen className="h-5 w-5" />} label="Lessons completed" value={lessons} />
        <StatTile icon={<Target className="h-5 w-5" />} label="Quiz attempts" value={attempts.length} />
        <StatTile icon={<TrendingUp className="h-5 w-5" />} label="Average score" value={`${avg}%`} />
      </div>
      <div className="surface-card mt-4 p-5">
        <h2 className="text-lg">Average score by topic</h2>
        {chart.length ? (
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis domain={[0, 100]} fontSize={12} />
                <Tooltip />
                <Bar dataKey="avg" fill="var(--primary)" radius={6} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No quiz attempts yet.</p>
        )}
      </div>
    </>
  );
}
