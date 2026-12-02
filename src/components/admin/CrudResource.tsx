import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui-states";

export type FieldType = "text" | "textarea" | "number" | "select" | "boolean" | "list";

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  required?: boolean;
  placeholder?: string;
  defaultValue?: string | number | boolean;
}

type Row = Record<string, unknown>;

/**
 * Small config-driven CRUD table shared by every admin page, so each page
 * only describes its fields instead of repeating form + table code.
 */
export function CrudResource({
  table,
  select = "*",
  orderBy = "created_at",
  ascending = true,
  fields,
  title,
  rowTitle,
  rowSubtitle,
  filter,
  fixedValues,
}: {
  table: string;
  select?: string;
  orderBy?: string;
  ascending?: boolean;
  fields: Field[];
  title: string;
  rowTitle: (row: Row) => string;
  rowSubtitle?: (row: Row) => string;
  filter?: { column: string; value: string } | null;
  fixedValues?: Record<string, unknown>;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const client = supabase as unknown as {
    from: (t: string) => {
      select: (s: string) => {
        order: (c: string, o: { ascending: boolean }) => Promise<{ data: Row[] | null; error: Error | null }>;
        eq: (c: string, v: string) => {
          order: (c: string, o: { ascending: boolean }) => Promise<{ data: Row[] | null; error: Error | null }>;
        };
      };
      insert: (values: Row) => Promise<{ error: Error | null }>;
      update: (values: Row) => { eq: (c: string, v: string) => Promise<{ error: Error | null }> };
      delete: () => { eq: (c: string, v: string) => Promise<{ error: Error | null }> };
    };
  };

  const list = useQuery({
    queryKey: ["admin", table, filter?.value ?? null],
    queryFn: async () => {
      const base = client.from(table).select(select);
      const { data, error } = filter
        ? await base.eq(filter.column, filter.value).order(orderBy, { ascending })
        : await base.order(orderBy, { ascending });
      if (error) throw error;
      return data ?? [];
    },
  });

  function openCreate() {
    const initial: Record<string, string> = {};
    for (const field of fields) initial[field.name] = String(field.defaultValue ?? "");
    setForm(initial);
    setEditing(null);
    setOpen(true);
  }

  function openEdit(row: Row) {
    const initial: Record<string, string> = {};
    for (const field of fields) {
      const value = row[field.name];
      initial[field.name] = Array.isArray(value) ? value.join(", ") : value === null || value === undefined ? "" : String(value);
    }
    setForm(initial);
    setEditing(row);
    setOpen(true);
  }

  function serialise(): Row {
    const payload: Row = { ...(fixedValues ?? {}) };
    for (const field of fields) {
      const raw = form[field.name] ?? "";
      if (field.type === "number") payload[field.name] = raw === "" ? 0 : Number(raw);
      else if (field.type === "boolean") payload[field.name] = raw === "true";
      else if (field.type === "list")
        payload[field.name] = raw
          .split(",")
          .map((part) => part.trim())
          .filter(Boolean);
      else payload[field.name] = raw;
    }
    return payload;
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    const payload = serialise();
    const { error } = editing
      ? await client.from(table).update(payload).eq("id", String(editing["id"]))
      : await client.from(table).insert(payload);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(editing ? "Saved." : "Created.");
    setOpen(false);
    queryClient.invalidateQueries({ queryKey: ["admin", table] });
  }

  async function remove(row: Row) {
    if (!confirm(`Delete "${rowTitle(row)}"? This cannot be undone.`)) return;
    const { error } = await client.from(table).delete().eq("id", String(row["id"]));
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Deleted.");
    queryClient.invalidateQueries({ queryKey: ["admin", table] });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg">{title}</h2>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="h-4 w-4" aria-hidden /> Add new
        </button>
      </div>

      {open ? (
        <form onSubmit={save} className="surface-card space-y-3 p-5">
          <h3 className="text-base font-semibold">{editing ? "Edit" : "Create"}</h3>
          {fields.map((field) => (
            <label key={field.name} className="block text-sm font-medium">
              {field.label}
              {field.type === "textarea" ? (
                <textarea
                  value={form[field.name] ?? ""}
                  required={field.required}
                  onChange={(e) => setForm((prev) => ({ ...prev, [field.name]: e.target.value }))}
                  rows={4}
                  className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
                  placeholder={field.placeholder}
                />
              ) : field.type === "select" || field.type === "boolean" ? (
                <select
                  value={form[field.name] ?? ""}
                  onChange={(e) => setForm((prev) => ({ ...prev, [field.name]: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
                >
                  {(field.type === "boolean"
                    ? [
                        { value: "true", label: "Yes" },
                        { value: "false", label: "No" },
                      ]
                    : (field.options ?? [])
                  ).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.type === "number" ? "number" : "text"}
                  value={form[field.name] ?? ""}
                  required={field.required}
                  onChange={(e) => setForm((prev) => ({ ...prev, [field.name]: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
                  placeholder={field.placeholder}
                />
              )}
            </label>
          ))}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-border px-5 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {list.isLoading ? (
        <LoadingState />
      ) : list.error ? (
        <ErrorState message={list.error.message} onRetry={() => list.refetch()} />
      ) : !list.data?.length ? (
        <EmptyState title="Nothing here yet" description="Use “Add new” to create the first entry." />
      ) : (
        <ul className="space-y-2">
          {list.data.map((row) => (
            <li key={String(row["id"])} className="surface-card flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{rowTitle(row)}</p>
                {rowSubtitle ? <p className="truncate text-xs text-muted-foreground">{rowSubtitle(row)}</p> : null}
              </div>
              <button
                type="button"
                onClick={() => openEdit(row)}
                className="rounded-full border border-border p-2"
                aria-label="Edit"
              >
                <Pencil className="h-4 w-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => remove(row)}
                className="rounded-full border border-border p-2 text-destructive"
                aria-label="Delete"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
