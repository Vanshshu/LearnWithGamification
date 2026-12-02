/**
 * Keeps the active language, the document (lang/dir/font) and the signed-in
 * learner's saved preference in sync. Changes are instant: i18next re-renders
 * every component using useTranslation — no reload, no state reset.
 */
import { createContext, useCallback, useContext, useEffect, useRef, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { I18nextProvider, useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, useProfile } from "@/hooks/useAuth";
import { ensureFont, ensureLanguage, i18n, storeLanguage, storedLanguage } from "./config";
import { DEFAULT_LANGUAGE, isLanguageCode, languageDef, type LanguageCode } from "./languages";

interface LanguageContextValue {
  language: LanguageCode;
  setLanguage: (code: LanguageCode) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: DEFAULT_LANGUAGE,
  setLanguage: async () => {},
});

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

export function I18nRoot({ children }: { children: ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      <LanguageSync>{children}</LanguageSync>
    </I18nextProvider>
  );
}

function LanguageSync({ children }: { children: ReactNode }) {
  const { i18n: instance } = useTranslation();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const queryClient = useQueryClient();
  const adopted = useRef<string | null>(null);

  const current: LanguageCode = isLanguageCode(instance.language) ? instance.language : DEFAULT_LANGUAGE;

  // Restore the device preference after hydration.
  useEffect(() => {
    void ensureLanguage(storedLanguage());
  }, []);

  // Keep <html lang/dir> and the script font in step with the language.
  useEffect(() => {
    document.documentElement.lang = current;
    document.documentElement.dir = languageDef(current).dir;
    ensureFont(current);
    // Dynamic content (subjects, lessons, quizzes) is fetched per language.
    queryClient.invalidateQueries({ predicate: (q) => q.queryKey.includes("i18n") });
  }, [current, queryClient]);

  // Signed-in learners: adopt the language saved on their profile once.
  useEffect(() => {
    const saved = profile?.language;
    if (!profile || adopted.current === profile.id) return;
    adopted.current = profile.id;
    if (isLanguageCode(saved) && saved !== current) {
      // A device choice made while signed out wins only if the profile is still default.
      if (saved === "en" && current !== "en") {
        void supabase.from("profiles").update({ language: current }).eq("id", profile.id);
        return;
      }
      void ensureLanguage(saved).then(() => storeLanguage(saved));
    }
  }, [profile, current]);

  const setLanguage = useCallback(
    async (code: LanguageCode) => {
      await ensureLanguage(code);
      storeLanguage(code);
      if (user) {
        const { error } = await supabase.from("profiles").update({ language: code }).eq("id", user.id);
        if (!error) queryClient.setQueryData(["profile", user.id], (old: Record<string, unknown> | undefined) => (old ? { ...old, language: code } : old));
      }
    },
    [user, queryClient],
  );

  return <LanguageContext.Provider value={{ language: current, setLanguage }}>{children}</LanguageContext.Provider>;
}
