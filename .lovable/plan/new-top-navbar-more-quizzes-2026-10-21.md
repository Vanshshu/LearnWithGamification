# New top navbar + more quizzes

## 1. Navbar in the style of the screenshot
A floating, rounded, dark "pill" bar at the top of every page:
- Left: square logo badge ("G" with gradient border) + "Gamified Learning" name + small tag chip "Rural Education".
- Middle: horizontal links. Active link gets a highlighted pill (dark fill, cyan text).
  - Logged out (home page): Home, Features, How it works, Subjects, Badges, Login.
  - Logged in: Dashboard, Subjects, Quizzes, Progress, Achievements, Challenges, For You, AI Tutor (extra items — Notifications, Profile, Settings, Admin — go in a "More" menu to keep it one line).
- Right: Level/XP chip (amber outline, like "Lite 3D"), a light/dark theme toggle (sun icon), and a gradient call-to-action button ("Sign up free" when logged out, "Log out" / profile when logged in).
- Mobile: links collapse into a hamburger menu that opens a dropdown panel.
- The current left sidebar is replaced by this top navbar.
- Dark mode added (theme toggle remembers choice).

## 2. More quizzes per topic
- Add a second and third quiz to every topic at different levels (Beginner, Intermediate, Advanced), 5 questions each, mixing multiple choice, true/false and short answer, each with an explanation.
- Also add a few new topics per subject (e.g. Maths: Decimals, Geometry basics; Science: Plants, Human body; English: Tenses; Computer: Internet safety; GK: India geography) each with a quiz.
- Quizzes page gets a level filter (All / Beginner / Intermediate / Advanced).

## Technical details
- New `TopNav` component used in `AppShell` and the landing page; colors via new tokens in `src/styles.css` (gradient, nav surface), `.dark` theme class toggled on `<html>` with localStorage.
- Quiz/topic data inserted via data inserts (no schema change), status PUBLISHED.
- Verify in browser: navbar desktop + mobile, quizzes list shows new quizzes and one plays.
