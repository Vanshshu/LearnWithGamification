import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";
import { AdminGuard, adminHead } from "@/components/admin/AdminGuard";
import { CrudResource } from "@/components/admin/CrudResource";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/admin/badges")({
  head: adminHead(`Manage badges — ${APP_NAME}`, "Create badges and the rules learners need to earn them."),
  component: () => (
    <AdminGuard>
      <PageHeader title="Badges" description="Criteria is checked on the server whenever a learner earns progress." />
      <CrudResource
        table="badges"
        title="All badges"
        rowTitle={(row) => `${String(row["icon"])} ${String(row["name"])}`}
        rowSubtitle={(row) => `${String(row["description"])} · +${String(row["xp_reward"])} XP`}
        fields={[
          { name: "code", label: "Code (unique)", type: "text", required: true, placeholder: "FIRST_LESSON" },
          { name: "name", label: "Name", type: "text", required: true },
          { name: "description", label: "Description", type: "textarea", required: true },
          { name: "icon", label: "Icon (emoji)", type: "text", defaultValue: "🏅" },
          { name: "xp_reward", label: "XP reward", type: "number", defaultValue: 20 },
        ]}
      />
    </AdminGuard>
  ),
});
