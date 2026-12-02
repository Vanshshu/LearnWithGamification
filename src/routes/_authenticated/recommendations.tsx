import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { EmptyState, LoadingState } from "@/components/ui-states";
import { useAuth } from "@/hooks/useAuth";
import { recommendationsQuery } from "@/lib/queries";
import { generateRecommendation } from "@/lib/ai.functions";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/recommendations")({
  head: () => ({
    meta: [
      { title: `For you — ${APP_NAME}` },
      { name: "description", content: "Personal suggestions for what to learn or revise next." },
      { property: "og:title", content: `For you — ${APP_NAME}` },
      { property: "og:description", content: "Personalised next steps based on your results." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RecommendationsPage,
});

function RecommendationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const recommendations = useQuery(recommendationsQuery(user?.id));
  const refresh = useServerFn(generateRecommendation);
  const [busy, setBusy] = useState(false);

  async function makeNew() {
    setBusy(true);
    try {
      await refresh();
      await queryClient.invalidateQueries({ queryKey: ["recommendations"] });
      toast.success("Fresh suggestion ready.");
    } catch {
      toast.error("We couldn't create a suggestion right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function dismiss(id: string) {
    const { error } = await supabase.from("recommendations").update({ is_dismissed: true }).eq("id", id);
    if (error) {
      toast.error("Could not hide this suggestion.");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["recommendations"] });
  }

  return (
    <div>
      <PageHeader
        title="For you"
        description="Based on your scores, mastery and the level you are working at."
        right={
          <button
            type="button"
            onClick={makeNew}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" aria-hidden />
            {busy ? "Thinking…" : "Suggest something"}
          </button>
        }
      />

      {recommendations.isLoading ? (
        <LoadingState />
      ) : !recommendations.data?.length ? (
        <EmptyState
          title="No suggestions yet"
          description="Finish a lesson or quiz, or tap “Suggest something” above."
        />
      ) : (
        <ul className="space-y-3">
          {recommendations.data.map((item) => (
            <li key={item.id} className="surface-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg">{item.action}</h2>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold">{item.difficulty}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{item.reason}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {item.topic_id ? (
                  <Link
                    to="/topics/$topicId"
                    params={{ topicId: item.topic_id }}
                    className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
                  >
                    Open topic
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  className="rounded-full border border-border px-5 py-2 text-sm font-semibold"
                >
                  Hide
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
