/**
 * Content translation service (server only).
 * Originals stay in English in their own tables; translated copies of the
 * user-facing fields live in content_translations, keyed by table + id +
 * language. A hash of the source fields detects edits and re-translates.
 * IDs, correct answers and scoring data are never sent for translation.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { languageName } from "@/i18n/languages";

export const TRANSLATABLE_FIELDS = {
  subjects: ["name", "description"],
  topics: ["title", "description", "prerequisites"],
  learning_objectives: ["objective"],
  learning_contents: ["title", "sections", "summary", "key_points", "revision_notes"],
  quizzes: ["title"],
  questions: ["prompt", "options", "explanation"],
  badges: ["name", "description"],
  challenges: ["title", "description"],
  recommendations: ["action", "reason"],
  notifications: ["title", "body"],
} as const;

export type TranslatableTable = keyof typeof TRANSLATABLE_FIELDS;
type Fields = Record<string, unknown>;

async function hashOf(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await crypto.subtle.digest("SHA-1", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Accept the AI output only if it has exactly the same shape as the source. */
function sameShape(source: unknown, translated: unknown): boolean {
  if (typeof source === "string") return typeof translated === "string";
  if (source === null || source === undefined) return true;
  if (Array.isArray(source)) {
    return Array.isArray(translated) && translated.length === source.length && source.every((s, i) => sameShape(s, translated[i]));
  }
  if (typeof source === "object") {
    if (!translated || typeof translated !== "object") return false;
    return Object.keys(source as object).every((k) => sameShape((source as Fields)[k], (translated as Fields)[k]));
  }
  return true;
}

async function translateBatch(language: string, batch: Record<string, Fields>): Promise<Record<string, Fields>> {
  const { aiText } = await import("./ai.server");
  const lang = languageName(language);
  const raw = await aiText({
    system: [
      `You translate school learning content for rural students into ${lang}.`,
      "Input is a JSON object of records. Return a JSON object with exactly the same keys and structure, translating every human-readable string value.",
      "Use simple, student-friendly vocabulary in native script. Keep numbers, formulas, math symbols, emojis and units intact.",
      "Keep English technical terms only when needed, followed by a short explanation in brackets.",
      "Do not add, remove or reorder items. Return JSON only, no markdown.",
    ].join(" "),
    prompt: JSON.stringify(batch),
  });
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  return JSON.parse(cleaned) as Record<string, Fields>;
}

export async function getTranslations(
  db: SupabaseClient,
  table: TranslatableTable,
  ids: string[],
  language: string,
  scope?: { userId: string },
): Promise<Record<string, Fields>> {
  if (language === "en" || ids.length === 0) return {};
  const fields = TRANSLATABLE_FIELDS[table] as readonly string[];

  let query = db.from(table).select(["id", ...fields].join(",")).in("id", ids);
  if (scope) query = query.eq("user_id", scope.userId);
  const { data: rows } = await query;
  const sources = ((rows ?? []) as unknown as Fields[]).map((row) => {
    const picked: Fields = {};
    for (const f of fields) picked[f] = row[f];
    return { id: String(row["id"]), fields: picked };
  });
  if (!sources.length) return {};

  const { data: cached } = await db
    .from("content_translations")
    .select("source_id, data, source_hash")
    .eq("source_table", table)
    .eq("language", language)
    .in("source_id", sources.map((s) => s.id));
  const cacheById = new Map((cached ?? []).map((c) => [c.source_id as string, c]));

  const result: Record<string, Fields> = {};
  const todo: { id: string; fields: Fields; hash: string }[] = [];
  for (const source of sources) {
    const hash = await hashOf(source.fields);
    const hit = cacheById.get(source.id);
    if (hit && hit.source_hash === hash) result[source.id] = hit.data as Fields;
    else todo.push({ ...source, hash });
  }

  // Lessons are long, so translate them in smaller batches.
  const size = table === "learning_contents" ? 1 : table === "questions" ? 10 : 20;
  const batches: (typeof todo)[] = [];
  for (let i = 0; i < todo.length; i += size) batches.push(todo.slice(i, i + size));

  await Promise.all(
    batches.map(async (batch) => {
      try {
        const out = await translateBatch(language, Object.fromEntries(batch.map((b) => [b.id, b.fields])));
        const upserts = [];
        for (const item of batch) {
          const translated = out[item.id];
          if (!translated || !sameShape(item.fields, translated)) continue;
          result[item.id] = translated;
          upserts.push({ source_table: table, source_id: item.id, language, data: translated, source_hash: item.hash });
        }
        if (upserts.length) {
          await db.from("content_translations").upsert(upserts, { onConflict: "source_table,source_id,language" });
        }
      } catch (error) {
        console.error("translation batch failed", table, language, error instanceof Error ? error.message : error);
      }
    }),
  );

  return result;
}
