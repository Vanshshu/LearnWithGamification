# Learnwithgame

Build a complete full-stack web application named:

"Gamified Learning Platform For Rural Education"

This is a final-year major project designed to provide accessible, engaging and personalized self-learning for students, especially learners from rural areas.

IMPORTANT PROJECT RULES:

1. The exact project name is:

   Gamified Learning Platform For Rural Education

2. Do NOT use the name NurtureX anywhere.

3. There is NO Teacher role.

4. There is NO Parent role.

5. The main user is a Student/Learner who uses the platform independently.

6. There is an Admin role only for managing educational content and the platform.

7. Do not create separate teacher or parent dashboards.

8. Build the application as a real functional full-stack application, not just a static UI.

9. Keep the architecture modular so a mobile application can use the same backend APIs in the future.

CORE IDEA:

The learner signs up, logs in, selects a subject and topic, learns through interactive content, attempts quizzes, receives instant feedback, and the system analyzes performance.

Based on the learner's performance, the system should adapt the difficulty of future content:

- Below 50%: reinforcement / easier content

- 50–69%: additional practice

- 70–89%: maintain current difficulty

- 90% or above: increase difficulty

These thresholds must be configurable in the backend rather than hardcoded throughout the frontend.

The system should support three difficulty levels:

BEGINNER

INTERMEDIATE

ADVANCED

The content can come from:

1. Admin-created/uploaded educational content

2. AI-generated educational content

AI-generated content must always be generated within the selected subject, topic and learning objective. AI must NOT invent the overall syllabus.

==================================================

TECHNOLOGY

==================================================

Use a modern production-ready stack supported by Lovable.

Frontend:

- React

- TypeScript

- Tailwind CSS

- Responsive design

- Modern component architecture

Backend:

- Use Lovable's backend capabilities

- Supabase/PostgreSQL for database and authentication if appropriate

- Server-side functions/edge functions for secure AI API calls

Authentication:

- Email/password signup

- Login

- Logout

- Forgot password

- Protected routes

- Role-based access

- Secure session handling

AI:

Create an AI service abstraction so the AI provider can be changed later.

Never expose an AI API key in frontend code.

AI functions should include:

- generateLesson()

- generateExplanation()

- generateExamples()

- generateQuiz()

- generateHint()

- generateSummary()

- generateRevisionContent()

- generateRecommendation()

AI output should use structured JSON wherever possible and validate the returned data before storing/displaying it.

==================================================

USER FLOW

==================================================

Landing Page

      ↓

Sign Up / Login

      ↓

Student Dashboard

      ↓

Select Subject

      ↓

Select Topic

      ↓

AI Recommendation / Learning Content

      ↓

Learn

      ↓

Practice / Quiz

      ↓

Instant Feedback

      ↓

Performance Analysis

      ↓

Adaptive Difficulty

      ↓

Personalized Next Content

      ↓

XP / Coins / Badges / Levels / Streak

      ↓

Progress Dashboard

      ↓

Continue Learning

==================================================

STUDENT FEATURES

==================================================

Create these main student modules:

1. Dashboard

2. Subjects

3. Topics

4. Learning Content

5. AI Tutor

6. Quiz

7. Adaptive Learning

8. Progress Tracking

9. Gamification

10. Achievements

11. Challenges

12. Recommendations

13. Notifications

14. Profile

15. Settings

==================================================

DASHBOARD

==================================================

Create a modern student dashboard containing:

- Welcome message

- Current level

- XP

- Coins

- Current streak

- Progress percentage

- Continue Learning card

- Recommended Topic

- Recent Quiz Results

- Recent Achievements

- Daily Challenge

- Subject progress

- Learning statistics

The dashboard should be visually engaging but not overloaded.

Use cards, progress bars, charts and achievement indicators.

==================================================

SUBJECTS

==================================================

Create a subject browsing system.

Example subjects:

- Mathematics

- Science

- English

- Computer Science

- General Knowledge

The admin must be able to add/edit/delete subjects.

Each subject contains topics.

Example:

Mathematics

 ├── Number System

 ├── Algebra

 ├── Geometry

 ├── Percentage

 └── Probability

Do not hardcode this structure permanently. Store it in the database.

==================================================

TOPICS

==================================================

Each topic should contain:

- Title

- Description

- Subject

- Learning objectives

- Difficulty

- Estimated learning time

- Prerequisites

- Status

A topic should be linked to learning content and quizzes.

==================================================

LEARNING CONTENT

==================================================

Learning content should support:

- Explanation

- Examples

- Key concepts

- Important points

- Images where applicable

- Interactive elements

- Practice questions

- Summary

- Revision material

Show content in small understandable sections rather than huge paragraphs.

Add:

Previous

Next

Mark as Complete

Ask AI Tutor

Practice Topic

==================================================

AI CONTENT ENGINE

==================================================

Build an AI Content Engine.

When a student selects:

Subject

+

Topic

+

Difficulty

+

Learning objective

the AI can generate appropriate educational content.

The AI-generated lesson should contain:

- Title

- Introduction

- Explanation

- Examples

- Key points

- Practice questions

- Summary

- Difficulty

- Estimated time

AI content must be generated according to the selected learning objective.

Do not allow arbitrary AI-generated syllabus creation.

Store generated content when appropriate so it can be reused.

==================================================

AI TUTOR

==================================================

Create an AI Tutor interface.

The student can ask questions related to the current topic.

The AI Tutor should:

- Explain concepts simply

- Give examples

- Provide hints

- Explain incorrect answers

- Generate additional practice

- Summarize the topic

- Help with revision

The AI Tutor should remain within the educational context of the selected subject/topic whenever possible.

==================================================

QUIZ SYSTEM

==================================================

Create a complete quiz system.

Question types:

- Multiple Choice

- True/False

- Short Answer

Each quiz should have:

- Subject

- Topic

- Difficulty

- Questions

- Time limit

- Passing score

After submission show:

- Score

- Correct answers

- Incorrect answers

- Explanation

- Accuracy

- Time taken

- Topic performance

- Recommended next action

Do not reveal answers before submission.

==================================================

ADAPTIVE LEARNING ENGINE

==================================================

Create an adaptive learning system.

Analyze:

- Quiz score

- Accuracy

- Recent performance

- Number of attempts

- Topic mastery

- Time spent

- Incorrect question categories

Difficulty rules:

< 50%

→ reinforcement and easier material

50–69%

→ additional practice

70–89%

→ maintain difficulty

>= 90%

→ increase difficulty

The system should recommend the next lesson/topic based on performance.

Create a reusable adaptiveLearningService.

==================================================

PROGRESS TRACKING

==================================================

Track:

- Lessons completed

- Topics completed

- Quiz scores

- Average accuracy

- Time spent

- Topic mastery

- Current difficulty

- Overall progress

- Streak

- XP earned

Create a progress dashboard with charts.

==================================================

GAMIFICATION

==================================================

Create a complete gamification system.

XP examples:

Complete lesson = +20 XP

Complete quiz = +30 XP

Score 90%+ = +20 bonus XP

Daily login = +10 XP

Complete challenge = +50 XP

The backend must validate and award XP.

The frontend must never directly assign XP.

Create:

- XP

- Coins

- Levels

- Badges

- Achievements

- Streaks

- Daily challenges

Example badges:

First Lesson

7 Day Streak

Quiz Master

10 Lessons Completed

Perfect Score

Fast Learner

Create a visually attractive achievement section.

==================================================

RECOMMENDATION SYSTEM

==================================================

Recommend the next learning activity based on:

- Current performance

- Topic mastery

- Difficulty

- Previous attempts

- Completed topics

- Learning history

Examples:

"Revise Fractions"

"Try a beginner Algebra lesson"

"You're ready for Intermediate Geometry"

==================================================

NOTIFICATIONS

==================================================

Create notifications for:

- Achievement unlocked

- New challenge

- Streak reminder

- Recommended lesson

- Quiz result

- Level up

==================================================

ADMIN MODULE

==================================================

Create a separate protected Admin Dashboard.

The Admin can:

- Manage subjects

- Manage topics

- Manage learning objectives

- Create learning content

- Edit learning content

- Upload reference content

- Create quizzes

- Manage questions

- Manage badges

- Manage challenges

- Review AI-generated content

- Approve/reject AI-generated content

- View learner analytics

IMPORTANT:

Admin is NOT a teacher.

Do not create teacher-specific functionality.

==================================================

DATABASE

==================================================

Create a proper normalized database structure.

Core tables/entities should include:

users

profiles

subjects

topics

learning_objectives

learning_contents

quizzes

questions

quiz_attempts

progress

achievements

badges

xp_transactions

streaks

challenges

recommendations

ai_interactions

notifications

Use proper foreign keys and relationships.

Add timestamps.

Use Row Level Security where appropriate.

Students should only be able to access their own private progress, attempts, XP, achievements and profile information.

Public educational content can be readable according to its publication status.

Admin-only operations must be protected.

==================================================

UI / UX

==================================================

Create a modern educational UI.

Design goals:

- Simple

- Clean

- Friendly

- Gamified

- Mobile responsive

- Low-bandwidth friendly

- Easy to understand

- Accessible

Avoid an overly corporate design.

Use:

- Rounded cards

- Progress indicators

- Friendly icons

- Clear typography

- Subject cards

- Achievement cards

- Learning progress visualizations

Use a consistent design system throughout the application.

==================================================

PAGES

==================================================

Create these pages:

PUBLIC:

/

Landing Page

/login

/signup

/forgot-password

STUDENT:

/dashboard

/subjects

/subjects/:id

/topics/:id

/learn/:id

/quiz/:id

/quiz/:id/result

/progress

/achievements

/challenges

/recommendations

/ai-tutor

/notifications

/profile

/settings

ADMIN:

/admin

/admin/subjects

/admin/topics

/admin/objectives

/admin/content

/admin/content/create

/admin/quizzes

/admin/questions

/admin/badges

/admin/challenges

/admin/ai-content

/admin/analytics

==================================================

SECURITY

==================================================

Implement:

- Authentication

- Authorization

- Protected routes

- Role-based access

- Row Level Security

- Secure server-side AI API calls

- Environment variables for secrets

- Input validation

- Error handling

- No API keys in frontend

- No sensitive information in client logs

==================================================

ERROR HANDLING

==================================================

Create proper:

- Loading states

- Empty states

- Error states

- API error handling

- AI failure fallback

- Quiz submission failure handling

- Authentication errors

Do not leave buttons that do nothing.

Every major button should perform a real action or clearly indicate that the functionality is not yet available.

==================================================

LOW-BANDWIDTH CONSIDERATIONS

==================================================

Because the project targets rural education:

- Keep pages lightweight

- Avoid unnecessary animations

- Optimize images

- Lazy load where appropriate

- Minimize API calls

- Cache suitable learning content

- Make the interface responsive on low-end devices

Prepare the architecture for future offline/PWA support, but do not overcomplicate the first version.

==================================================

MULTILINGUAL PREPARATION

==================================================

Prepare the architecture so that English, Hindi and Odia can be added later.

Do not translate the entire application yet.

Keep UI strings organized so localization can be added later.

==================================================

IMPORTANT DEVELOPMENT APPROACH

==================================================

DO NOT attempt to create every feature blindly in one huge implementation.

First:

1. Analyze the complete requirements.

2. Create the application architecture.

3. Create the database schema.

4. Create the navigation and page structure.

5. Implement authentication.

6. Implement student dashboard.

7. Implement subjects and topics.

8. Implement learning content.

9. Implement quiz system.

10. Implement progress tracking.

11. Implement gamification.

12. Implement adaptive learning.

13. Implement AI content generation.

14. Implement AI Tutor.

15. Implement recommendations.

16. Implement notifications.

17. Implement admin dashboard.

18. Implement analytics.

19. Test the complete system.

20. Fix all errors.

21. Verify all important user flows.

For every phase:

- Implement the feature

- Run/build the application

- Check for errors

- Fix errors

- Verify the feature

- Then move to the next phase

Do not break existing functionality while adding new modules.

==================================================

CODE QUALITY

==================================================

Use reusable components.

Avoid duplicated code.

Use clear naming.

Use modular services.

Keep business logic out of UI components whenever possible.

Add comments only where they improve understanding.

Keep the project understandable for a final-year engineering student who will need to explain the architecture and code during a project viva.

==================================================

IMPORTANT

==================================================

Before making major implementation changes, show me a concise implementation plan and proposed database schema.

Do not create Teacher or Parent modules.

Do not rename the project.

The final application name everywhere should be:

Gamified Learning Platform For Rural Education

Start by creating the project architecture, database design and initial application structure.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://learnwithgame.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8cb3dada-423a-4e78-b7f2-f926e61ecd37).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
