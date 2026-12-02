import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { EmptyState, LoadingState } from "@/components/ui-states";
import { useAuth } from "@/hooks/useAuth";
import { notificationsQuery } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({
    meta: [
      { title: `Notifications — ${APP_NAME}` },
      { name: "description", content: "Badges unlocked, quiz results, streak reminders and new challenges." },
      { property: "og:title", content: `Notifications — ${APP_NAME}` },
      { property: "og:description", content: "Your latest learning updates." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const notifications = useQuery(notificationsQuery(user?.id));

  async function markAllRead() {
    const { error } = await supabase.from("notifications").update({ is_read: true }).eq("is_read", false);
    if (error) {
      toast.error("Could not update your notifications.");
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }

  const unread = (notifications.data ?? []).filter((n) => !n.is_read).length;

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} unread` : "You are all caught up."}
        right={
          unread ? (
            <button
              type="button"
              onClick={markAllRead}
              className="rounded-full border border-border px-4 py-2 text-sm font-semibold"
            >
              Mark all as read
            </button>
          ) : null
        }
      />
      {notifications.isLoading ? (
        <LoadingState />
      ) : !notifications.data?.length ? (
        <EmptyState icon="🔔" title="No notifications yet" description="Your rewards and results will show up here." />
      ) : (
        <ul className="space-y-2">
          {notifications.data.map((item) => (
            <li
              key={item.id}
              className={`surface-card p-4 ${item.is_read ? "" : "border-l-4 border-l-primary"}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">{item.title}</h2>
                <span className="text-xs text-muted-foreground">
                  {new Date(item.created_at).toLocaleDateString()}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
