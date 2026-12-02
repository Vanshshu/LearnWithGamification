/**
 * Regenerates src/i18n/locales/<lang>.json from the English master file.
 * Usage: bun scripts/translate-locales.ts hi bn   (no args = all missing)
 * Needs LOVABLE_API_KEY. Re-run for a language after adding English keys.
 */
import en from "../src/i18n/locales/en.ts";
import { existsSync, readFileSync, writeFileSync } from "fs";

const LANGS: Record<string, string> = {
  hi: "Hindi (हिन्दी)", bn: "Bengali (বাংলা)", mr: "Marathi (मराठी)", ta: "Tamil (தமிழ்)",
  te: "Telugu (తెలుగు)", gu: "Gujarati (ગુજરાતી)", kn: "Kannada (ಕನ್ನಡ)", ml: "Malayalam (മലയാളം)",
  pa: "Punjabi (ਪੰਜਾਬੀ, Gurmukhi script)", ur: "Urdu (اردو)", or: "Odia (ଓଡ଼ିଆ)",
};

type Flat = Record<string, string>;
function flatten(obj: Record<string, unknown>, prefix = "", out: Flat = {}): Flat {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") out[key] = v;
    else flatten(v as Record<string, unknown>, key, out);
  }
  return out;
}
function unflatten(flat: Flat) {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(flat)) {
    const parts = k.split(".");
    let cur = out;
    for (const p of parts.slice(0, -1)) cur = cur[p] ??= {};
    cur[parts.at(-1)!] = v;
  }
  return out;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function callAI(lang: string, chunk: Flat): Promise<Flat> {
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.LOVABLE_API_KEY}` },
    body: JSON.stringify({
      model: "google/gemini-3.8-flash",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are a professional translator for a school learning app used by rural students in India. Translate every JSON value into natural, simple, student-friendly ${lang}. Keep JSON keys unchanged; keep {{placeholders}} exactly; keep emojis, numbers, %, "XP" and symbols as-is; use native script only. Return only a JSON object with the same keys.`,
        },
        { role: "user", content: JSON.stringify(chunk) },
      ],
    }),
  });
  if (!res.ok) throw new Error(`${res.status}`);
  const data = (await res.json()) as { choices: { message: { content: string } }[] };
  return JSON.parse(data.choices[0]!.message.content);
}

const flat = flatten(en as Record<string, unknown>);
const keys = Object.keys(flat);
const requested = process.argv.slice(2);
const targets = Object.keys(LANGS).filter((c) => (requested.length ? requested.includes(c) : !existsSync(`src/i18n/locales/${c}.json`)));

for (const code of targets) {
  const file = `src/i18n/locales/${code}.json`;
  const previous: Flat = existsSync(file) ? flatten(JSON.parse(readFileSync(file, "utf8"))) : {};
  const result: Flat = {};
  const todo = keys.filter((k) => !previous[k]);
  for (const k of keys) if (previous[k]) result[k] = previous[k]!;
  for (let i = 0; i < todo.length; i += 160) {
    const chunk = Object.fromEntries(todo.slice(i, i + 160).map((k) => [k, flat[k]!]));
    let out: Flat = {};
    for (let attempt = 0; attempt < 8; attempt++) {
      try {
        out = await callAI(LANGS[code]!, chunk);
        break;
      } catch (e) {
        if (attempt === 7) throw e;
        await sleep(10000 * (attempt + 1));
      }
    }
    for (const k of Object.keys(chunk)) if (typeof out[k] === "string" && out[k]) result[k] = out[k]!;
  }
  const missing = keys.filter((k) => !result[k]);
  writeFileSync(file, JSON.stringify(unflatten(Object.fromEntries(keys.filter((k) => result[k]).map((k) => [k, result[k]!]))), null, 1));
  console.log(code, "written; missing keys:", missing.length);
}
