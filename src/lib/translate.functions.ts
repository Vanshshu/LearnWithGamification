import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LANGUAGE_CODES } from "@/i18n/languages";

const shared = ["subjects", "topics", "learning_objectives", "learning_contents", "quizzes", "questions", "badges", "challenges"] as const;
const personal = ["recommendations", "notifications"] as const;

const languageSchema = z.enum(LANGUAGE_CODES as [string, ...string[]]);

/** Translations for shared learning content (also used on the public landing page). */
export const getContentTranslations = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({ table: z.enum(shared), ids: z.array(z.string().uuid()).max(100), language: languageSchema })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getTranslations } = await import("./translate.server");
    return (await getTranslations(supabaseAdmin, data.table, data.ids, data.language)) as Record<string, Record<string, string | string[] | { heading: string; body: string }[]>>;
  });

/** Translations for the learner's own suggestions and notifications. */
export const getPersonalTranslations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({ table: z.enum(personal), ids: z.array(z.string().uuid()).max(100), language: languageSchema })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getTranslations } = await import("./translate.server");
    return (await getTranslations(supabaseAdmin, data.table, data.ids, data.language, { userId: context.userId })) as Record<string, Record<string, string | string[]>>;
  });
