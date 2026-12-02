import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { ProgressBar } from "@/components/ProgressBar";
import { EmptyState, LoadingState } from "@/components/ui-states";
import { useAuth } from "@/hooks/useAuth";
import { challengesQuery } from "@/lib/queries";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/challenges")({
  head: () => ({
    meta: [
      { title: `Daily challenges — ${APP_NAME}` },
      { name: "description", content: "Small daily goals that earn you extra XP and coins." },
      { property: "og:title", content: `Daily challenges — ${APP_NAME}` },
      { property: "og:description", content: "Complete daily goals for bonus rewards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChallengesPage,
});

function ChallengesPage() {
  const { user } = useAuth();
  const challenges = useQuery(challengesQuery(user?.id));

  if (challenges.isLoading) return <LoadingState />;

  if (!challenges.data?.length)
    return (
      <div>
        <PageHeader title="Daily challenges" />
        <EmptyState title="No active challenges" description="New challenges will appear here soon." />
      </div>
    );

  return (
    <div>
      <PageHeader title="Daily challenges" description="Finish these today for bonus XP and coins." />
      <div className="space-y-3">
        {challenges.data.map((challenge) => {
          const count = challenge.progress?.progress_count ?? 0;
          const complete = challenge.progress?.is_completed ?? false;
          return (
            <div key={challenge.id} className="surface-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg">{challenge.title}</h2>
                <span className="rounded-full bg-accent/25 px-3 py-1 text-xs font-semibold text-accent-foreground">
                  +{challenge.xp_reward} XP · +{challenge.coin_reward} coins
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{challenge.description}</p>
              <div className="mt-3">
                <ProgressBar value={(count / challenge.goal_count) * 100} tone={complete ? "accent" : "primary"} />
                <p className="mt-1 text-xs text-muted-foreground">
                  {complete ? "Completed today 🎉" : `${count} / ${challenge.goal_count} done today`}
                </p>
              </div>
              {!complete ? (
                <Link
                  to="/subjects"
                  className="mt-3 inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
                >
                  Start now
                </Link>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
