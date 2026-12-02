/**
 * Overlay translated fields onto database rows for the active language.
 * Translations are cached in React Query (and in the database), so each row
 * is translated once per language and switching back is instant.
 */
import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getContentTranslations, getPersonalTranslations } from "@/lib/translate.functions";
import { useLanguage } from "./LanguageProvider";

type SharedTable =
  | "subjects"
  | "topics"
  | "learning_objectives"
  | "learning_contents"
  | "quizzes"
  | "questions"
  | "badges"
  | "challenges";
type PersonalTable = "recommendations" | "notifications";

type WithId = { id: string };

export function useLocalized<T extends WithId>(
  table: SharedTable | PersonalTable,
  rows: readonly (T | null | undefined)[] | null | undefined,
) {
  const { language } = useLanguage();
  const isPersonal = table === "recommendations" || table === "notifications";
  const fetchShared = useServerFn(getContentTranslations);
  const fetchPersonal = useServerFn(getPersonalTranslations);

  const ids = useMemo(
    () => [...new Set((rows ?? []).filter(Boolean).map((r) => (r as T).id))].sort().slice(0, 100),
    [rows],
  );

  const query = useQuery({
    queryKey: ["i18n", table, language, ids],
    enabled: language !== "en" && ids.length > 0,
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    queryFn: () =>
      isPersonal
        ? fetchPersonal({ data: { table: table as PersonalTable, ids, language } })
        : fetchShared({ data: { table: table as SharedTable, ids, language } }),
  });

  const map = query.data as Record<string, Record<string, unknown>> | undefined;

  const tr = useCallback(
    <R extends WithId | null | undefined>(row: R): R => {
      if (!row || !map) return row;
      const extra = map[(row as WithId).id];
      return extra ? ({ ...row, ...extra } as R) : row;
    },
    [map],
  );

  return { tr, translating: query.isFetching, language };
}
