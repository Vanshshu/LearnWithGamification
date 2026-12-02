import { TopNav } from "@/components/TopNav";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  Bell,
  BookOpen,
  Bot,
  Brain,
  Flame,
  GraduationCap,
  LineChart,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { APP_NAME } from "@/lib/strings";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `${APP_NAME}` },
      {
        name: "description",
        content:
          "A free, gamified self-learning platform for rural students: subjects, lessons, quizzes, an AI tutor, XP, badges and adaptive difficulty.",
      },
      { property: "og:title", content: APP_NAME },
      {
        property: "og:description",
        content: "Learn at your own pace with lessons, quizzes, an AI tutor and rewards that adapt to you.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: GraduationCap,
    title: "Learn step by step",
    text: "Short lessons in simple language, split into small sections with examples, key points and a summary.",
  },
  {
    icon: Target,
    title: "Practice with quizzes",
    text: "Multiple-choice, true/false and short-answer questions with a timer, instant feedback and explanations.",
  },
  {
    icon: TrendingUp,
    title: "Adaptive difficulty",
    text: "Score below 50% and you get easier revision; score 90%+ and the next lesson gets harder. Always the right level.",
  },
  {
    icon: Bot,
    title: "AI tutor",
    text: "Ask questions about your current topic and get simple explanations, hints, examples and practice questions.",
  },
  {
    icon: Award,
    title: "Badges and streaks",
    text: "Earn XP, coins, levels and badges like First Lesson, 7 Day Streak, Quiz Master and Perfect Score.",
  },
  {
    icon: Sparkles,
    title: "Made for low bandwidth",
    text: "Light pages that load fast on slow connections and basic phones — built for rural learners.",
  },
];

const xpRules = [
  { icon: BookOpen, label: "Finish a lesson", xp: "+20 XP" },
  { icon: Target, label: "Complete a quiz", xp: "+30 XP" },
  { icon: Trophy, label: "Score 90% or more", xp: "+20 XP bonus" },
  { icon: Flame, label: "Log in every day", xp: "+10 XP" },
  { icon: Zap, label: "Finish a daily challenge", xp: "+50 XP" },
];

const badges = [
  { emoji: "🎓", name: "First Lesson", how: "Complete your first lesson" },
  { emoji: "🔥", name: "7 Day Streak", how: "Learn 7 days in a row" },
  { emoji: "🎯", name: "Quiz Master", how: "Pass 10 quizzes" },
  { emoji: "📚", name: "10 Lessons", how: "Complete 10 lessons" },
  { emoji: "💯", name: "Perfect Score", how: "Get 100% on a quiz" },
  { emoji: "⚡", name: "Fast Learner", how: "Finish a lesson quickly" },
];

const adaptiveLevels = [
  { range: "Below 50%", action: "Reinforcement", text: "You get an easier lesson and revision of the basics." },
  { range: "50–69%", action: "Extra practice", text: "More practice questions on the same topic." },
  { range: "70–89%", action: "Keep going", text: "You stay at the current level and move forward." },
  { range: "90% and above", action: "Level up", text: "The next lesson moves to a harder difficulty." },
];

function Landing() {
  const { data: subjects } = useQuery({
    queryKey: ["landing-subjects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subjects")
        .select("id, name, description, icon")
        .eq("is_published", true)
        .order("sort_order")
        .limit(6);
      if (error) return [];
      return data ?? [];
    },
  });

  return (
    <div className="min-h-screen">
      <TopNav />

      <section className="mx-auto max-w-5xl px-4 py-10 text-center sm:py-16">
        <span className="inline-block rounded-full bg-accent/25 px-4 py-1 text-sm font-semibold text-accent-foreground">
          Free · Self-paced · Works on slow internet
        </span>
        <h1 className="mx-auto mt-5 max-w-3xl text-4xl leading-tight sm:text-5xl">
          Learn any subject at your own pace, and level up while you do it
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground">
          Pick a subject, read a short lesson, take a quiz and get instant feedback. The platform studies your results
          and gives you easier or harder content next — so you always learn at the right level.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            to="/signup"
            className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
          >
            Create a free account
          </Link>
          <Link to="/login" className="rounded-full border border-border px-6 py-3 text-sm font-semibold">
            I already have an account
          </Link>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-5xl px-4 pb-14">
        <h2 className="text-center text-2xl">Everything you get as a learner</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="surface-card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                <feature.icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mt-3 text-lg">{feature.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-5xl px-4 pb-14">
        <div className="surface-card p-6">
          <h2 className="text-center text-2xl">How it works</h2>
          <ol className="mx-auto mt-5 grid max-w-3xl gap-3 text-left text-sm sm:grid-cols-2">
            {[
              "Sign up with your email",
              "Choose a subject and topic",
              "Read the lesson in small parts",
              "Take the quiz and see explanations",
              "Get your next lesson at the right difficulty",
              "Collect XP, coins, badges and streaks",
            ].map((step, i) => (
              <li key={step} className="flex items-start gap-3 rounded-xl bg-secondary/60 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-14">
        <h2 className="text-center text-2xl">Earn XP for everything you do</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-muted-foreground">
          XP raises your level, and coins and badges mark your milestones. Your streak grows every day you learn.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {xpRules.map((rule) => (
            <div key={rule.label} className="surface-card p-4 text-center">
              <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-accent/25 text-accent-foreground">
                <rule.icon className="h-5 w-5" aria-hidden />
              </span>
              <p className="mt-2 text-sm font-medium">{rule.label}</p>
              <p className="mt-1 text-sm font-bold text-primary">{rule.xp}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-14">
        <h2 className="text-center text-2xl">Badges you can unlock</h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((badge) => (
            <div key={badge.name} className="surface-card flex items-center gap-3 p-4">
              <span className="text-3xl" aria-hidden>
                {badge.emoji}
              </span>
              <div>
                <p className="text-sm font-semibold">{badge.name}</p>
                <p className="text-xs text-muted-foreground">{badge.how}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-14">
        <div className="surface-card p-6">
          <div className="flex items-center justify-center gap-2">
            <Brain className="h-6 w-6 text-primary" aria-hidden />
            <h2 className="text-2xl">Learning that adapts to you</h2>
          </div>
          <p className="mx-auto mt-2 max-w-xl text-center text-sm text-muted-foreground">
            After every quiz, the platform looks at your score and recent performance to decide what you should do
            next.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {adaptiveLevels.map((level) => (
              <div key={level.range} className="rounded-xl bg-secondary/60 p-4">
                <p className="text-sm font-bold text-primary">{level.range}</p>
                <p className="mt-1 text-sm font-semibold">{level.action}</p>
                <p className="mt-1 text-xs text-muted-foreground">{level.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-14">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="surface-card p-6">
            <div className="flex items-center gap-2">
              <Bot className="h-6 w-6 text-primary" aria-hidden />
              <h2 className="text-xl">Your personal AI tutor</h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li>• Ask any question about the topic you're studying</li>
              <li>• Get simple explanations and real-life examples</li>
              <li>• Ask for hints when you're stuck on a question</li>
              <li>• Get extra practice questions and quick summaries for revision</li>
            </ul>
          </div>
          <div className="surface-card p-6">
            <div className="flex items-center gap-2">
              <LineChart className="h-6 w-6 text-primary" aria-hidden />
              <h2 className="text-xl">Track your progress</h2>
            </div>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li>• See lessons and topics completed, quiz scores and accuracy</li>
              <li>• Watch your streak, XP and level grow on your dashboard</li>
              <li>• Get personal suggestions like "Revise Fractions" or "Try beginner Algebra"</li>
              <li>• Take on daily challenges and get notified about new achievements</li>
            </ul>
          </div>
        </div>
      </section>

      {subjects && subjects.length > 0 ? (
        <section id="subjects" className="mx-auto max-w-5xl px-4 pb-14">
          <h2 className="text-center text-2xl">Subjects ready to explore</h2>
          <p className="mx-auto mt-2 max-w-xl text-center text-sm text-muted-foreground">
            New subjects and topics are added regularly. Create a free account to start learning.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map((subject) => (
              <div key={subject.id} className="surface-card p-5">
                <span className="text-2xl" aria-hidden>
                  {subject.icon ?? "📘"}
                </span>
                <h3 className="mt-2 text-lg">{subject.name}</h3>
                {subject.description ? (
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{subject.description}</p>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-5xl px-4 pb-16">
        <div className="surface-card p-8 text-center">
          <Bell className="mx-auto h-8 w-8 text-primary" aria-hidden />
          <h2 className="mt-3 text-2xl">Ready to start your learning streak?</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            It takes less than a minute to create an account. Your first lesson and your first badge are waiting.
          </p>
          <Link
            to="/signup"
            className="mt-5 inline-block rounded-full bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground"
          >
            Create a free account
          </Link>
        </div>
      </section>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">{APP_NAME}</footer>
    </div>
  );
}
