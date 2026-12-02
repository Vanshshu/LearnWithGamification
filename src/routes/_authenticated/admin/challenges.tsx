import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";
import { AdminGuard, adminHead } from "@/components/admin/AdminGuard";
import { CrudResource } from "@/components/admin/CrudResource";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/admin/challenges")({
  head: adminHead(`Manage challenges — ${APP_NAME}`, "Set up daily challenges with XP and coin rewards."),
  component: () => (
    <AdminGuard>
      <PageHeader title="Daily challenges" />
      <CrudResource
        table="challenges"
        title="All challenges"
        rowTitle={(row) => String(row["title"])}
        rowSubtitle={(row) =>
          `${String(row["goal_type"])} × ${String(row["goal_count"])} · +${String(row["xp_reward"])} XP · ${
            row["is_active"] ? "Active" : "Inactive"
          }`
        }
        fields={[
          { name: "title", label: "Title", type: "text", required: true },
          { name: "description", label: "Description", type: "textarea", required: true },
          {
            name: "goal_type",
            label: "Goal",
            type: "select",
            defaultValue: "COMPLETE_LESSON",
            options: [
              { value: "COMPLETE_LESSON", label: "Complete lessons" },
              { value: "COMPLETE_QUIZ", label: "Complete quizzes" },
            ],
          },
          { name: "goal_count", label: "How many", type: "number", defaultValue: 1 },
          { name: "xp_reward", label: "XP reward", type: "number", defaultValue: 50 },
          { name: "coin_reward", label: "Coin reward", type: "number", defaultValue: 5 },
          { name: "is_active", label: "Active", type: "boolean", defaultValue: true },
        ]}
      />
    </AdminGuard>
  ),
});
