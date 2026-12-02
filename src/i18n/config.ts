/**
 * Central i18n setup. English ships in the main bundle as the fallback;
 * every other language is fetched once on demand and cached in the i18n
 * instance, so switching languages never reloads the page.
 *
 * The selected language is stored in localStorage (guests, survives refresh)
 * and in profiles.language (signed-in users, restored on next login).
 */
import i18next, { type i18n as I18nInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en";
import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, isLanguageCode, languageDef, type LanguageCode } from "./languages";

export const i18n = i18next.createInstance();

void i18n.use(initReactI18next).init({
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  resources: { en: { translation: en } },
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

const loaded = new Set<string>([DEFAULT_LANGUAGE]);
const bundles = import.meta.glob<{ default: Record<string, unknown> }>("./locales/*.json");

/** Load a language bundle if needed and switch the active language. Idempotent. */
export async function ensureLanguage(code: string): Promise<I18nInstance> {
  const target: LanguageCode = isLanguageCode(code) ? code : DEFAULT_LANGUAGE;
  if (!loaded.has(target)) {
    const loader = bundles[`./locales/${target}.json`];
    if (loader) {
      const bundle = await loader();
      i18n.addResourceBundle(target, "translation", bundle.default, true, true);
      loaded.add(target);
    }
  }
  if (i18n.language !== target) await i18n.changeLanguage(target);
  return i18n;
}

/** Guest preference saved on this device. */
export function storedLanguage(): LanguageCode {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;
  const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return isLanguageCode(stored) ? stored : DEFAULT_LANGUAGE;
}

export function storeLanguage(code: LanguageCode) {
  if (typeof window !== "undefined") window.localStorage.setItem(LANGUAGE_STORAGE_KEY, code);
}

const fontCache = new Set<string>();

/** Inject the Google font for the selected script once, only when needed. */
export function ensureFont(code: string) {
  const family = languageDef(code).font;
  if (!family || typeof document === "undefined" || fontCache.has(family)) return;
  fontCache.add(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@400;600;700&display=swap`;
  document.head.appendChild(link);
}

/** Active language for non-React code (e.g. toasts in plain functions). */
export function currentLanguage(): LanguageCode {
  return isLanguageCode(i18n.language) ? i18n.language : DEFAULT_LANGUAGE;
}
