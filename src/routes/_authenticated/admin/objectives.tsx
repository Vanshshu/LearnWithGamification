import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/AppShell";
import { AdminGuard, adminHead } from "@/components/admin/AdminGuard";
import { CrudResource } from "@/components/admin/CrudResource";
import { LoadingState } from "@/components/ui-states";
import { topicsQuery } from "@/lib/queries";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/_authenticated/admin/objectives")({
  head: adminHead(
    `Learning objectives — ${APP_NAME}`,
    "Define what a learner should be able to do after each topic.",
  ),
  component: () => (
    <AdminGuard>
      <ObjectivesAdmin />
    </AdminGuard>
  ),
});

function ObjectivesAdmin() {
  const topics = useQuery(topicsQuery());
  const [topicId, setTopicId] = useState<string>("");

  if (topics.isLoading) return <LoadingState />;
  const list = topics.data ?? [];
  const selected = topicId || list[0]?.id || "";

  return (
    <>
      <PageHeader title="Learning objectives" description="These guide both admins and the AI content engine." />
      <label className="mb-4 block text-sm font-medium">
        Topic
        <select
          value={selected}
          onChange={(e) => setTopicId(e.target.value)}
          className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
        >
          {list.map((topic) => (
            <option key={topic.id} value={topic.id}>
              {topic.subjects?.name} · {topic.title}
            </option>
          ))}
        </select>
      </label>
      {selected ? (
        <CrudResource
          key={selected}
          table="learning_objectives"
          title="Objectives for this topic"
          orderBy="sort_order"
          filter={{ column: "topic_id", value: selected }}
          fixedValues={{ topic_id: selected }}
          rowTitle={(row) => String(row["objective"])}
          fields={[
            { name: "objective", label: "Objective", type: "textarea", required: true },
            { name: "sort_order", label: "Sort order", type: "number", defaultValue: 1 },
          ]}
        />
      ) : null}
    </>
  );
}
