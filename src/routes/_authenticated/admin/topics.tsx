import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { AdminGuard, adminHead } from "@/components/admin/AdminGuard";
import { CrudResource } from "@/components/admin/CrudResource";
import { LoadingState } from "@/components/ui-states";
import { subjectsQuery } from "@/lib/queries";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/admin/topics")({
  head: adminHead(`Manage topics — ${APP_NAME}`, "Create topics inside each subject with difficulty and timing."),
  component: () => (
    <AdminGuard>
      <TopicsAdmin />
    </AdminGuard>
  ),
});

function TopicsAdmin() {
  const subjects = useQuery(subjectsQuery());
  if (subjects.isLoading) return <LoadingState />;

  const subjectOptions = (subjects.data ?? []).map((subject) => ({ value: subject.id, label: subject.name }));
  const nameById = new Map(subjectOptions.map((option) => [option.value, option.label]));

  return (
    <>
      <PageHeader title="Topics" description="Each topic belongs to one subject." />
      <CrudResource
        table="topics"
        title="All topics"
        orderBy="sort_order"
        rowTitle={(row) => String(row["title"])}
        rowSubtitle={(row) =>
          `${nameById.get(String(row["subject_id"])) ?? "Subject"} · ${String(row["difficulty"])} · ${
            row["is_published"] ? "Published" : "Hidden"
          }`
        }
        fields={[
          {
            name: "subject_id",
            label: "Subject",
            type: "select",
            options: subjectOptions,
            defaultValue: subjectOptions[0]?.value ?? "",
          },
          { name: "title", label: "Title", type: "text", required: true },
          { name: "slug", label: "Slug", type: "text", required: true },
          { name: "description", label: "Description", type: "textarea", required: true },
          {
            name: "difficulty",
            label: "Difficulty",
            type: "select",
            defaultValue: "BEGINNER",
            options: [
              { value: "BEGINNER", label: "Beginner" },
              { value: "INTERMEDIATE", label: "Intermediate" },
              { value: "ADVANCED", label: "Advanced" },
            ],
          },
          { name: "estimated_minutes", label: "Estimated minutes", type: "number", defaultValue: 15 },
          { name: "prerequisites", label: "Prerequisites (comma separated)", type: "list" },
          { name: "sort_order", label: "Sort order", type: "number", defaultValue: 1 },
          { name: "is_published", label: "Published", type: "boolean", defaultValue: true },
        ]}
      />
    </>
  );
}
