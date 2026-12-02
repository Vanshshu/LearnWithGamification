/**
 * The 12 supported languages. `native` is how the language writes its own
 * name; `dir` drives right-to-left layout for Urdu; `font` is the Google
 * font family loaded on demand so we never ship unused script fonts.
 */
export type LanguageCode =
  | "en"
  | "hi"
  | "bn"
  | "mr"
  | "ta"
  | "te"
  | "gu"
  | "kn"
  | "ml"
  | "pa"
  | "ur"
  | "or";

export interface LanguageDef {
  code: LanguageCode;
  native: string;
  english: string;
  dir: "ltr" | "rtl";
  /** Google Fonts family that covers this script (undefined for English). */
  font?: string;
}

export const LANGUAGES: LanguageDef[] = [
  { code: "en", native: "English", english: "English", dir: "ltr" },
  { code: "hi", native: "हिन्दी", english: "Hindi", dir: "ltr", font: "Noto Sans Devanagari" },
  { code: "bn", native: "বাংলা", english: "Bengali", dir: "ltr", font: "Noto Sans Bengali" },
  { code: "mr", native: "मराठी", english: "Marathi", dir: "ltr", font: "Noto Sans Devanagari" },
  { code: "ta", native: "தமிழ்", english: "Tamil", dir: "ltr", font: "Noto Sans Tamil" },
  { code: "te", native: "తెలుగు", english: "Telugu", dir: "ltr", font: "Noto Sans Telugu" },
  { code: "gu", native: "ગુજરાતી", english: "Gujarati", dir: "ltr", font: "Noto Sans Gujarati" },
  { code: "kn", native: "ಕನ್ನಡ", english: "Kannada", dir: "ltr", font: "Noto Sans Kannada" },
  { code: "ml", native: "മലയാളം", english: "Malayalam", dir: "ltr", font: "Noto Sans Malayalam" },
  { code: "pa", native: "ਪੰਜਾਬੀ", english: "Punjabi", dir: "ltr", font: "Noto Sans Gurmukhi" },
  { code: "ur", native: "اردو", english: "Urdu", dir: "rtl", font: "Noto Nastaliq Urdu" },
  { code: "or", native: "ଓଡ଼ିଆ", english: "Odia", dir: "ltr", font: "Noto Sans Oriya" },
];

export const DEFAULT_LANGUAGE: LanguageCode = "en";
/** 1-year cookie so the server can render the right language during SSR. */
export const LANGUAGE_COOKIE = "app_lang";
export const LANGUAGE_STORAGE_KEY = "app-lang";

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);

export function isLanguageCode(value: unknown): value is LanguageCode {
  return typeof value === "string" && (LANGUAGE_CODES as string[]).includes(value);
}

export function languageDef(code: string): LanguageDef {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0]!;
}

/** Native name of a language, used inside AI prompts. */
export function languageName(code: string): string {
  return languageDef(code).native;
}

export function dirFor(code: string): "ltr" | "rtl" {
  return languageDef(code).dir;
}
