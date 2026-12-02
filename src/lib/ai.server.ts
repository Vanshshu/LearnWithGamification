/**
 * AI service abstraction. The rest of the app never talks to a provider
 * directly — swap the implementation here to change provider.
 * Runs server-side only; the API key never reaches the browser.
 */
const GATEWAY_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const MODEL = "gemini-3.5-flash-lite";

export class AiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

interface AiRequest {
  system: string;
  prompt: string;
  /** Optional strict JSON schema; when given the model returns JSON. */
  schema?: { name: string; schema: Record<string, unknown> };
}


async function callGateway({ system, prompt, schema }: AiRequest): Promise<string> {
  const key = process.env["GEMINI_API_KEY"];

  if (!key) {
    throw new AiError("Gemini API key is not configured.", 401);
  }

  const body: Record<string, unknown> = {
    model: MODEL,
    messages: [
      {
        role: "system",
        content: system,
      },
      {
        role: "user",
        content: schema
          ? `${prompt}\nReturn only valid JSON matching this schema:\n${JSON.stringify(schema.schema)}`
          : prompt,
      },
    ],
    stream: false,
  };

  if (schema) {
    body["response_format"] = {
      type: "json_object",
    };
  }

  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error("Gemini API error:", res.status, detail);

    if (res.status === 429) {
      throw new AiError("AI usage limit reached. Please try again later.", 429);
    }

    throw new AiError("Gemini API error: " + res.status, res.status);
  }

  const data = (await res.json()) as {
    choices?: {
      message?: {
        content?: string;
      };
    }[];
  };

  return data.choices?.[0]?.message?.content?.trim() ?? "";
}

export async function aiText(req: AiRequest): Promise<string> {
  const out = await callGateway(req);
  if (!out) throw new AiError("The AI did not return an answer. Please try again.");
  return out;
}

export async function aiJson<T>(req: AiRequest & { schema: NonNullable<AiRequest["schema"]> }): Promise<T> {
  const out = await callGateway(req);
  try {
    return JSON.parse(out) as T;
  } catch {
    throw new AiError("The AI returned content we could not read. Please try again.");
  }
}

/** Shared guardrail: AI never invents syllabus, only works inside the chosen scope. */
export function tutorSystemPrompt(scope: {
  subject: string;
  topic: string;
  objective?: string;
  difficulty: string;
  /** Native language name, e.g. "हिन्दी". Defaults to English. */
  language?: string;
}) {
  const language = scope.language ?? "English";
  return [
    "You are an educational AI tutor for rural students in India.",
    `The user's selected language is ${language}. Always respond entirely in this language.`,
    "Explain concepts using simple, student-friendly vocabulary, short sentences and everyday examples (farming, markets, cricket, cooking).",
    "Translate headings, examples, explanations, summaries, practice questions and answer options.",
    "Do not unnecessarily mix English with the selected language. Use English technical terms only when necessary, and explain their meaning in the selected language.",
    "Maintain the same language throughout unless the student explicitly requests another language.",
    `Stay strictly inside this scope: subject "${scope.subject}", topic "${scope.topic}"${scope.objective ? `, learning objective "${scope.objective}"` : ""}.`,
    `Target difficulty: ${scope.difficulty}.`,
    "Never introduce new syllabus topics outside this scope. If a question is outside it, gently bring the student back to the topic.",
  ].join(" ");
}
