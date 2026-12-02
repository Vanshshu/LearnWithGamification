import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader, StatTile } from "@/components/AppShell";
import { LoadingState } from "@/components/ui-states";
import { useAuth, useIsAdmin, useProfile } from "@/hooks/useAuth";
import { achievementsQuery, progressQuery, streakQuery } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME } from "@/lib/strings";
import { Award, BookOpen, Flame, Zap } from "lucide-react";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: `My profile — ${APP_NAME}` },
      { name: "description", content: "Your name, avatar, class level and learning statistics." },
      { property: "og:title", content: `My profile — ${APP_NAME}` },
      { property: "og:description", content: "Your learner profile." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

const AVATARS = ["🦁", "🐯", "🦉", "🐥", "🌻", "🚀", "📚", "⭐"];

function ProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useProfile();
  const { data: isAdmin } = useIsAdmin();
  const streak = useQuery(streakQuery(user?.id));
  const progress = useQuery(progressQuery(user?.id));
  const achievements = useQuery(achievementsQuery(user?.id));

  const [fullName, setFullName] = useState("");
  const [avatar, setAvatar] = useState("🦁");
  const [grade, setGrade] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name);
    setAvatar(profile.avatar_emoji);
    setGrade(profile.grade_level ?? "");
  }, [profile]);

  if (isLoading || !profile) return <LoadingState />;

  const lessons = (progress.data ?? []).reduce((sum, row) => sum + row.lessons_completed, 0);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim(), avatar_emoji: avatar, grade_level: grade.trim() || null })
      .eq("id", user!.id);
    setSaving(false);
    if (error) {
      toast.error("Could not save your profile.");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["profile"] });
    toast.success("Profile saved.");
  }

  return (
    <div className="space-y-5">
      <PageHeader title="My profile" description={user?.email ?? ""} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile icon={<Zap className="h-5 w-5" />} label="XP" value={profile.xp} hint={`Level ${profile.level}`} />
        <StatTile icon={<BookOpen className="h-5 w-5" />} label="Lessons completed" value={lessons} />
        <StatTile icon={<Flame className="h-5 w-5" />} label="Streak" value={streak.data?.current_streak ?? 0} />
        <StatTile icon={<Award className="h-5 w-5" />} label="Badges" value={achievements.data?.length ?? 0} />
      </div>

      <form onSubmit={save} className="surface-card space-y-3 p-5">
        <h2 className="text-lg">Edit details</h2>
        <label className="block text-sm font-medium">
          Full name
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
          />
        </label>
        <label className="block text-sm font-medium">
          Class / grade (optional)
          <input
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            placeholder="Class 8"
            className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
          />
        </label>
        <div>
          <p className="text-sm font-medium">Avatar</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {AVATARS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => setAvatar(emoji)}
                className={`h-11 w-11 rounded-xl border text-xl ${
                  avatar === emoji ? "border-primary bg-secondary" : "border-border"
                }`}
                aria-label={`Choose avatar ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save profile"}
        </button>
      </form>

      <p className="text-xs text-muted-foreground">
        Account type: {isAdmin ? "Admin (content management)" : "Learner"}
      </p>
    </div>
  );
}
