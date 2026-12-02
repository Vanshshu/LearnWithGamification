import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { Bot, Send } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { subjectsQuery, topicsQuery } from "@/lib/queries";
import { askTutor } from "@/lib/ai.functions";
import { APP_NAME } from "@/lib/strings";
import { useTranslation } from "react-i18next";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useLocalized } from "@/i18n/useLocalized";

const searchSchema = z.object({ topicId: z.string().uuid().optional() });

export const Route = createFileRoute("/_authenticated/ai-tutor")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: `AI Tutor — ${APP_NAME}` },
      { name: "description", content: "Ask questions about your topic and get simple explanations, examples and hints." },
      { property: "og:title", content: `AI Tutor — ${APP_NAME}` },
      { property: "og:description", content: "Your patient AI study partner." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AiTutorPage,
});

type Kind = "TUTOR" | "EXPLANATION" | "EXAMPLES" | "HINT" | "SUMMARY" | "REVISION" | "PRACTICE";

const quickActions: { kind: Kind; label: string }[] = [
  { kind: "EXPLANATION", label: "aiTutor.qaExplain" },
  { kind: "EXAMPLES", label: "aiTutor.qaExamples" },
  { kind: "HINT", label: "aiTutor.qaHint" },
  { kind: "SUMMARY", label: "aiTutor.qaSummary" },
  { kind: "REVISION", label: "aiTutor.qaRevision" },
  { kind: "PRACTICE", label: "aiTutor.qaPractice" },
];

function AiTutorPage() {
  const { topicId: initialTopicId } = Route.useSearch();
  const { user } = useAuth();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const topics = useQuery(topicsQuery());
  const { tr: trTopic } = useLocalized("topics", topics.data);
  const subjectsList = useQuery(subjectsQuery());
  const { tr: trSubject } = useLocalized("subjects", subjectsList.data);
  const subjectName = (id: string) => trSubject(subjectsList.data?.find((s) => s.id === id))?.name ?? "";
  const ask = useServerFn(askTutor);

  const [topicId, setTopicId] = useState<string | undefined>(initialTopicId);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<{ role: "you" | "tutor"; text: string }[]>([]);

  async function send(text: string, kind: Kind = "TUTOR") {
    const trimmed = text.trim();
    if (!trimmed || busy || !user) return;
    setMessages((prev) => [...prev, { role: "you", text: trimmed }]);
    setQuestion("");
    setBusy(true);
    try {
      const result = await ask({ data: { topicId: topicId ?? null, kind, question: trimmed, language } });
      setMessages((prev) => [...prev, { role: "tutor", text: result.answer }]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "tutor",
          text:
            error instanceof Error && error.message
              ? error.message
              : t("aiTutor.errorFallback"),
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("aiTutor.title")}
        description={t("aiTutor.subtitle")}
      />

      <div className="surface-card p-4">
        <label className="block text-sm font-medium">
          {t("aiTutor.topicLabel")}
          <select
            value={topicId ?? ""}
            onChange={(e) => setTopicId(e.target.value || undefined)}
            className="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm"
          >
            <option value="">{t("aiTutor.generalRevision")}</option>
            {(topics.data ?? []).map((topic) => (
              <option key={topic.id} value={topic.id}>
                {subjectName(topic.subject_id)} · {trTopic(topic).title}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-3 flex flex-wrap gap-2">
          {quickActions.map((action) => (
            <button
              key={action.kind}
              type="button"
              disabled={busy}
              onClick={() => send(t(action.label), action.kind)}
              className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              {t(action.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="surface-card min-h-[16rem] space-y-3 p-4">
        {messages.length === 0 ? (
          <p className="flex items-center gap-2 py-8 text-center text-sm text-muted-foreground">
            <Bot className="h-5 w-5" aria-hidden /> {t("aiTutor.emptyChat")}
          </p>
        ) : (
          messages.map((message, i) => (
            <div
              key={i}
              className={
                message.role === "you"
                  ? "ml-auto max-w-[85%] rounded-2xl bg-primary px-4 py-2 text-sm text-primary-foreground"
                  : "mr-auto max-w-[85%] rounded-2xl bg-secondary px-4 py-2 text-sm whitespace-pre-wrap"
              }
            >
              {message.text}
            </div>
          ))
        )}
        {busy ? <p className="text-sm text-muted-foreground">{t("aiTutor.thinking")}</p> : null}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(question);
        }}
        className="flex gap-2"
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t("aiTutor.placeholder")}
          className="flex-1 rounded-full border border-input bg-card px-4 py-2.5 text-sm"
        />
        <button
          type="submit"
          disabled={busy || !question.trim()}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          <Send className="h-4 w-4" aria-hidden /> {t("aiTutor.ask")}
        </button>
      </form>
    </div>
  );
}
