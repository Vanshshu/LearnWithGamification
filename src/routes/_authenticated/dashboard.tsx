import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Award, BookOpen, Coins, Flame, Sparkles, Target, Trophy, Zap } from "lucide-react";
import { PageHeader, StatTile } from "@/components/AppShell";
import { LoadingState } from "@/components/ui-states";
import { useAuth, useProfile } from "@/hooks/useAuth";
import {
  achievementsQuery,
  attemptsQuery,
  challengesQuery,
  progressQuery,
  recommendationsQuery,
  streakQuery,
  subjectsQuery,
} from "@/lib/queries";
import { levelProgress } from "@/lib/adaptive";
import { dailyCheckIn } from "@/lib/learning.functions";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: `Dashboard — ${APP_NAME}` },
      { name: "description", content: "Your XP, streak, progress, daily challenge and what to learn next." },
      { property: "og:title", content: `Dashboard — ${APP_NAME}` },
      { property: "og:description", content: "Your learning dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const checkIn = useServerFn(dailyCheckIn);
  const { data: profile, isLoading: profileLoading } = useProfile();
  const { data: streak } = useQuery(streakQuery(user?.id));
  const { data: progress } = useQuery(progressQuery(user?.id));
  const { data: attempts } = useQuery(attemptsQuery(user?.id, 3));
  const { data: achievements } = useQuery(achievementsQuery(user?.id));
  const { data: challenges } = useQuery(challengesQuery(user?.id));
  const { data: recommendations } = useQuery(recommendationsQuery(user?.id));
  const { data: subjects } = useQuery(subjectsQuery());

  useEffect(() => {
    if (!user) return;
    checkIn()
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ["profile"] });
        queryClient.invalidateQueries({ queryKey: ["streak"] });
      })
      .catch(() => {
        /* check-in is a bonus; never block the dashboard */
      });
  }, [user, checkIn, queryClient]);

  if (profileLoading || !profile) return <LoadingState />;

  const levelPercent = levelProgress(profile.xp);
  const xpIntoLevel = profile.xp % 200;
  const continueRow = progress?.find((row) => !row.is_completed) ?? progress?.[0];
  const completedTopics = progress?.filter((row) => row.is_completed).length ?? 0;
  const totalLessons = progress?.reduce((sum, row) => sum + row.lessons_completed, 0) ?? 0;
  const avgAccuracy = progress?.length
    ? Math.round(progress.reduce((sum, row) => sum + Number(row.best_score), 0) / progress.length)
    : 0;
  const timeSpentMinutes = Math.round(
    (progress?.reduce((sum, row) => sum + row.time_spent_seconds, 0) ?? 0) / 60,
  );
  const dailyChallenge = challenges?.[0];
  const topRecommendation = recommendations?.[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Hello, ${profile.full_name.split(" ")[0]} 👋`}
        description="Here's where you left off. A little every day goes a long way."
      />

      <div className="surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Current level</p>
            <p className="text-3xl font-bold">Level {profile.level}</p>
            <p className="text-sm text-muted-foreground">
              {xpIntoLevel} / 200 XP towards Level {profile.level + 1}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm font-semibold">
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1">
              <Zap className="h-4 w-4" aria-hidden /> {profile.xp} XP
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1">
              <Coins className="h-4 w-4" aria-hidden /> {profile.coins}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-accent/25 px-3 py-1 text-accent-foreground">
              <Flame className="h-4 w-4" aria-hidden /> {streak?.current_streak ?? 0} day streak
            </span>
          </div>
        </div>
        <div className="mt-4">
          <ProgressBar value={levelPercent} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile icon={<BookOpen className="h-5 w-5" />} label="Lessons completed" value={totalLessons} />
        <StatTile icon={<Trophy className="h-5 w-5" />} label="Topics finished" value={completedTopics} />
        <StatTile icon={<Target className="h-5 w-5" />} label="Average best score" value={`${avgAccuracy}%`} />
        <StatTile icon={<Flame className="h-5 w-5" />} label="Time spent" value={`${timeSpentMinutes} min`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card p-5">
          <h2 className="text-lg">Continue learning</h2>
          {continueRow?.topics ? (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                {continueRow.topics.subjects?.name} · {continueRow.topics.title}
              </p>
              <div className="mt-3">
                <ProgressBar value={Math.round(Number(continueRow.mastery) * 100)} />
                <p className="mt-1 text-xs text-muted-foreground">
                  Mastery {Math.round(Number(continueRow.mastery) * 100)}% · Level {continueRow.current_difficulty}
                </p>
              </div>
              <Link
                to="/topics/$topicId"
                params={{ topicId: continueRow.topic_id }}
                className="mt-4 inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
              >
                Continue
              </Link>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                You haven't started a topic yet. Pick a subject and begin your first lesson.
              </p>
              <Link
                to="/subjects"
                className="mt-4 inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
              >
                Browse subjects
              </Link>
            </>
          )}
        </div>

        <div className="surface-card p-5">
          <h2 className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5" aria-hidden /> Recommended next
          </h2>
          {topRecommendation ? (
            <>
              <p className="mt-1 font-semibold">{topRecommendation.action}</p>
              <p className="text-sm text-muted-foreground">{topRecommendation.reason}</p>
              {topRecommendation.topic_id ? (
                <Link
                  to="/topics/$topicId"
                  params={{ topicId: topRecommendation.topic_id }}
                  className="mt-4 inline-block rounded-full border border-border px-5 py-2 text-sm font-semibold"
                >
                  Open topic
                </Link>
              ) : null}
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted-foreground">
                Finish a quiz and we'll suggest the best next step for you.
              </p>
              <Link
                to="/recommendations"
                className="mt-4 inline-block rounded-full border border-border px-5 py-2 text-sm font-semibold"
              >
                See suggestions
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="surface-card p-5">
          <h2 className="text-lg">Recent quiz results</h2>
          {attempts?.length ? (
            <ul className="mt-3 space-y-2">
              {attempts.map((attempt) => (
                <li key={attempt.id} className="flex items-center justify-between rounded-xl bg-secondary/60 p-3">
                  <span className="min-w-0 truncate text-sm">{attempt.topics?.title ?? attempt.quizzes?.title}</span>
                  <span
                    className={`ml-3 shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                      attempt.passed ? "bg-primary text-primary-foreground" : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {Math.round(Number(attempt.score))}%
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No quiz attempts yet.</p>
          )}
        </div>

        <div className="surface-card p-5">
          <h2 className="flex items-center gap-2 text-lg">
            <Award className="h-5 w-5" aria-hidden /> Recent achievements
          </h2>
          {achievements?.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {achievements.slice(0, 6).map((achievement) => (
                <li
                  key={achievement.id}
                  className="rounded-full bg-accent/25 px-3 py-1 text-sm font-semibold text-accent-foreground"
                >
                  {achievement.badges?.icon} {achievement.badges?.name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Complete your first lesson to unlock your first badge.
            </p>
          )}
        </div>
      </div>

      {dailyChallenge ? (
        <div className="surface-card p-5">
          <h2 className="flex items-center gap-2 text-lg">
            <Target className="h-5 w-5" aria-hidden /> Daily challenge
          </h2>
          <p className="mt-1 font-semibold">{dailyChallenge.title}</p>
          <p className="text-sm text-muted-foreground">{dailyChallenge.description}</p>
          <div className="mt-3">
            <ProgressBar
              value={((dailyChallenge.progress?.progress_count ?? 0) / dailyChallenge.goal_count) * 100}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {dailyChallenge.progress?.progress_count ?? 0} / {dailyChallenge.goal_count} done ·{" "}
              {dailyChallenge.xp_reward} XP reward
            </p>
          </div>
        </div>
      ) : null}

      <div className="surface-card p-5">
        <h2 className="text-lg">Subject progress</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(subjects ?? []).map((subject) => {
            const rows = (progress ?? []).filter((row) => row.topics?.subject_id === subject.id);
            const percent = rows.length
              ? Math.round((rows.reduce((sum, row) => sum + Number(row.mastery), 0) / rows.length) * 100)
              : 0;
            return (
              <Link
                key={subject.id}
                to="/subjects/$subjectId"
                params={{ subjectId: subject.id }}
                className="rounded-xl bg-secondary/60 p-3 transition-colors hover:bg-secondary"
              >
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span>
                    {subject.icon} {subject.name}
                  </span>
                  <span>{percent}%</span>
                </div>
                <div className="mt-2">
                  <ProgressBar value={percent} />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
