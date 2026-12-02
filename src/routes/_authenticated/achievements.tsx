import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { LoadingState } from "@/components/ui-states";
import { useAuth, useProfile } from "@/hooks/useAuth";
import { achievementsQuery, badgesQuery, streakQuery } from "@/lib/queries";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/achievements")({
  head: () => ({
    meta: [
      { title: `Achievements — ${APP_NAME}` },
      { name: "description", content: "Badges you have earned and the ones still waiting to be unlocked." },
      { property: "og:title", content: `Achievements — ${APP_NAME}` },
      { property: "og:description", content: "Your badges and rewards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AchievementsPage,
});

function AchievementsPage() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const badges = useQuery(badgesQuery());
  const earned = useQuery(achievementsQuery(user?.id));
  const streak = useQuery(streakQuery(user?.id));

  if (badges.isLoading) return <LoadingState />;

  const earnedIds = new Set((earned.data ?? []).map((row) => row.badge_id));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Achievements"
        description="Every badge you unlock is saved to your profile forever."
      />

      <div className="surface-card flex flex-wrap gap-3 p-5 text-sm font-semibold">
        <span className="rounded-full bg-secondary px-3 py-1">⚡ {profile?.xp ?? 0} XP</span>
        <span className="rounded-full bg-muted px-3 py-1">🪙 {profile?.coins ?? 0} coins</span>
        <span className="rounded-full bg-accent/25 px-3 py-1 text-accent-foreground">
          🔥 {streak.data?.current_streak ?? 0} day streak (best {streak.data?.longest_streak ?? 0})
        </span>
        <span className="rounded-full bg-secondary px-3 py-1">
          🏅 {earnedIds.size} / {badges.data?.length ?? 0} badges
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(badges.data ?? []).map((badge) => {
          const unlocked = earnedIds.has(badge.id);
          return (
            <div
              key={badge.id}
              className={`surface-card p-5 text-center ${unlocked ? "" : "opacity-60 grayscale"}`}
            >
              <span className="text-4xl" aria-hidden>
                {badge.icon}
              </span>
              <h2 className="mt-2 text-lg">{badge.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{badge.description}</p>
              <p className="mt-3 text-xs font-semibold">
                {unlocked ? "Unlocked ✅" : `Locked · +${badge.xp_reward} XP when you earn it`}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
