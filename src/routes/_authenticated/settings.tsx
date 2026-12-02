import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { LoadingState } from "@/components/ui-states";
import { useAuth, useProfile } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME, SUPPORTED_LANGUAGES } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: `Settings — ${APP_NAME}` },
      { name: "description", content: "Choose your language, change your password or sign out." },
      { property: "og:title", content: `Settings — ${APP_NAME}` },
      { property: "og:description", content: "Manage your account settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile, isLoading } = useProfile();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (isLoading || !profile) return <LoadingState />;

  async function changeLanguage(code: string) {
    if (code !== "en") {
      toast.message("Hindi and Odia are coming soon — the app is ready for them.");
      return;
    }
    const { error } = await supabase.from("profiles").update({ language: code }).eq("id", user!.id);
    if (error) {
      toast.error("Could not save your language.");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["profile"] });
    toast.success("Language saved.");
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
      // Lovable Cloud may require the current password for signed-in changes.
      ...(currentPassword ? { current_password: currentPassword } : {}),
    } as Parameters<typeof supabase.auth.updateUser>[0]);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    toast.success("Password updated.");
  }

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", replace: true });
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" description="Small things that make the app yours." />

      <div className="surface-card p-5">
        <h2 className="text-lg">Language</h2>
        <p className="text-sm text-muted-foreground">
          The app is in English today. Hindi and Odia are planned, and the app is already built to support them.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {SUPPORTED_LANGUAGES.map((language) => (
            <button
              key={language.code}
              type="button"
              onClick={() => changeLanguage(language.code)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                profile.language === language.code ? "border-primary bg-secondary" : "border-border"
              }`}
            >
              {language.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={changePassword} className="surface-card space-y-3 p-5">
        <h2 className="text-lg">Change password</h2>
        <label className="block text-sm font-medium">
          Current password
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
          />
        </label>
        <label className="block text-sm font-medium">
          New password
          <input
            type="password"
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {busy ? "Updating…" : "Update password"}
        </button>
      </form>

      <div className="surface-card p-5">
        <h2 className="text-lg">Data saving</h2>
        <p className="text-sm text-muted-foreground">
          Pages are kept light and lessons are cached after the first load, so the app works on slow connections.
        </p>
      </div>

      <button
        type="button"
        onClick={signOut}
        className="rounded-full border border-border px-5 py-2 text-sm font-semibold"
      >
        Log out
      </button>
    </div>
  );
}
