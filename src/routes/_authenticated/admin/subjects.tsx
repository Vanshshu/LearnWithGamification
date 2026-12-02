import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/AppShell";
import { AdminGuard, adminHead } from "@/components/admin/AdminGuard";
import { CrudResource } from "@/components/admin/CrudResource";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/admin/subjects")({
  head: adminHead(`Manage subjects — ${APP_NAME}`, "Add, edit and publish the subjects learners can study."),
  component: () => (
    <AdminGuard>
      <PageHeader title="Subjects" description="Add, edit or remove subjects." />
      <CrudResource
        table="subjects"
        title="All subjects"
        orderBy="sort_order"
        rowTitle={(row) => `${String(row["icon"] ?? "")} ${String(row["name"])}`}
        rowSubtitle={(row) => `${String(row["description"])} · ${row["is_published"] ? "Published" : "Hidden"}`}
        fields={[
          { name: "name", label: "Name", type: "text", required: true },
          { name: "slug", label: "Slug (url-friendly)", type: "text", required: true, placeholder: "mathematics" },
          { name: "description", label: "Description", type: "textarea", required: true },
          { name: "icon", label: "Icon (emoji)", type: "text", defaultValue: "📘" },
          { name: "color", label: "Colour label", type: "text", defaultValue: "teal" },
          { name: "sort_order", label: "Sort order", type: "number", defaultValue: 1 },
          { name: "is_published", label: "Published", type: "boolean", defaultValue: true },
        ]}
      />
    </AdminGuard>
  ),
});
