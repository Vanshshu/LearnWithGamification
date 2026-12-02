# Gamified Learning Platform For Rural Education

A self-learning platform where a student signs up, picks a subject and topic, learns, takes quizzes, gets instant feedback, and the system adapts difficulty and rewards progress. One extra role: Admin, for managing content. No teacher or parent roles.

## Approach

Build in phases, verifying each before moving on. Phase 1 (this plan's first delivery) sets up the backend, database, design system, navigation, and authentication. Later phases add learning, quizzes, gamification, AI, and the admin area.

## Phases

1. **Foundation** — Lovable Cloud backend, full database schema with security rules, seed subjects/topics, design system (warm, friendly, rounded, low-bandwidth), routing skeleton for every page.
2. **Auth** — signup, login, logout, forgot password, protected routes, student vs admin access, profile auto-created on signup.
3. **Student core** — dashboard, subjects list, subject detail, topic detail, learning content reader with sectioned content, Previous/Next/Mark complete.
4. **Quiz** — multiple choice, true/false, short answer; timer, passing score, answers hidden until submit; results page with score, accuracy, per-question explanations, time taken, next action.
5. **Progress + gamification** — XP, coins, levels, badges, achievements, streaks, daily challenges, charts. All awards computed and validated on the server; the browser never assigns XP.
6. **Adaptive engine + recommendations** — one shared service applying configurable score bands (<50 reinforce, 50-69 practice, 70-89 maintain, 90+ advance) stored as backend settings, driving the next recommended activity.
7. **AI** — server-side content engine and AI Tutor with structured, validated output, generated strictly inside the chosen subject/topic/objective. Generated lessons stored for reuse and admin review.
8. **Admin** — subjects, topics, objectives, content, quizzes, questions, badges, challenges, AI content review/approval, learner analytics.
9. **Notifications**, then end-to-end testing and fixes.

## Database design

- `profiles` — one per user: display name, level, xp, coins, preferred language, current difficulty.
- `user_roles` — separate role table (student / admin) to keep permissions safe.
- `subjects` → `topics` → `learning_objectives` — the syllabus, editable by admin, never hardcoded.
- `learning_contents` — sections (explanation, examples, key points, summary, revision) tied to topic + difficulty + objective; flags for source (admin or AI) and review status.
- `quizzes` → `questions` → `quiz_attempts` + `attempt_answers` — quizzes tied to topic and difficulty, with time limit and passing score.
- `progress` — per student per topic: mastery, completion, time spent, current difficulty.
- `xp_transactions`, `streaks`, `badges`, `achievements`, `challenges`, `challenge_progress` — gamification ledger.
- `recommendations`, `ai_interactions`, `notifications`, `app_settings` (holds the adaptive thresholds).

Every table carries timestamps and foreign keys. Row-level security: a student reads and writes only their own progress, attempts, XP, achievements, notifications and profile; published educational content is readable by signed-in users; create/edit/delete of content is admin-only.

## Technical notes

- React + TypeScript + Tailwind, TanStack Start routing, server functions for all privileged logic.
- AI calls run server-side only through a provider-agnostic service module (`generateLesson`, `generateExplanation`, `generateExamples`, `generateQuiz`, `generateHint`, `generateSummary`, `generateRevisionContent`, `generateRecommendation`), each returning schema-validated JSON. No key ever reaches the browser.
- Business logic lives in services (`adaptiveLearningService`, `gamificationService`, `progressService`) so a future mobile app can call the same backend.
- UI strings kept in a single strings module so Hindi and Odia can be added later without rewrites.
- Lightweight pages, minimal animation, lazy-loaded heavy routes, cached content reads.

## Out of scope

No teacher or parent modules. No offline/PWA in v1 (architecture leaves room for it). The name stays exactly "Gamified Learning Platform For Rural Education".
