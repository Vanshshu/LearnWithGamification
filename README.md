# Gamified Learning Platform For Rural Education

An AI-powered, gamified learning platform designed to make education more accessible, engaging and personalized for students, particularly learners from rural areas.

## Live Demo

[Explore the Application](https://learnwithgamification.shuklavansh13.workers.dev/)

## Project Overview

The Gamified Learning Platform For Rural Education is a final-year engineering project that combines artificial intelligence, gamification and personalized learning within a web-based educational platform.

The platform encourages independent learning through interactive lessons, quizzes, educational games, AI-assisted tutoring and progress tracking.

## Problem Statement

Students in rural areas often face educational challenges such as:

- Limited access to personalized learning resources.
- Lack of immediate academic feedback.
- Low engagement with traditional learning methods.
- Limited access to individual academic guidance.
- Differences in learning speed and understanding.

## Proposed Solution

The platform provides a centralized learning environment where students can study educational content, attempt quizzes, receive AI-assisted explanations and track their learning progress.

Gamification encourages consistent participation through rewards, achievements and challenges.

## Key Features

- Student registration and authentication
- Interactive student dashboard
- Subject and topic-based learning
- AI-powered tutor using Google Gemini
- Quiz-based assessments
- Educational games
- Learning progress tracking
- Gamification and achievements
- Personalized learning recommendations
- Challenges and notifications
- Separate admin dashboard
- Role-based access control

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Application development |
| TanStack Start | Full-stack application framework |
| Tailwind CSS | User interface styling |
| Vite | Development and build tooling |
| Supabase | Database and authentication |
| PostgreSQL | Relational database |
| Drizzle ORM | Database tooling |
| Google Gemini API | AI-powered educational assistance |
| Bun | Package management and development |
| Cloudflare Workers | Application deployment |
| GitHub | Version control |

## System Architecture

```mermaid
flowchart TD
    A[Student / Admin] --> B[React User Interface]
    B --> C[TanStack Start Application]
    C --> D[Supabase Authentication]
    C --> E[PostgreSQL Database]
    C --> F[Google Gemini API]
    G[Cloudflare Workers] --> C
```

## Student Module

The student module is designed to support independent learning through:

- Personalized dashboard
- Subjects and topics
- Learning materials
- AI tutor
- Quizzes and educational games
- Progress visualization
- Achievements and rewards
- Learning recommendations
- Profile management

## Admin Module

The admin module provides a separate interface for educational content and platform management.

- Subject and topic management
- Learning objective management
- Educational content management
- Quiz and question management
- Badge and challenge management
- AI-generated content management
- Learner analytics

The platform has two user roles: Student and Admin. It does not include separate teacher or parent modules.

## Adaptive Learning Approach

The proposed adaptive learning model uses student performance to determine suitable learning activities.

| Quiz Performance | Recommended Action |
|---|---|
| Below 50% | Reinforcement and easier learning material |
| 50–69% | Additional practice |
| 70–89% | Maintain current difficulty |
| 90% and above | Progress to higher difficulty |

## Gamification

The gamification approach is designed to improve student motivation through:

- Experience points (XP)
- Coins
- Levels
- Badges
- Achievements
- Learning streaks
- Daily challenges

## AI Integration

Google Gemini provides AI-assisted educational functionality, including concept explanations, learning assistance, practice support and revision guidance.

AI requests are handled through server-side functionality to avoid exposing private API credentials in the frontend.

## Database and Security

The application uses Supabase and PostgreSQL for persistent data storage.

Security mechanisms include:

- Supabase Authentication
- Role-based authorization
- Row Level Security (RLS)
- Protected application routes
- Environment variables for sensitive credentials
- Server-side AI integration

## Local Installation

### Prerequisites

- Git
- Bun
- Supabase account
- Google Gemini API key

### Clone the Repository

```bash
git clone https://github.com/Vanshshu/LearnWithGamification.git
cd LearnWithGamification
```

### Install Dependencies

```bash
bun install
```

### Configure Environment Variables

Create a `.env` file in the project root.

```env
SUPABASE_PROJECT_ID=your_project_id
SUPABASE_URL=your_supabase_url
SUPABASE_PUBLISHABLE_KEY=your_anon_key

VITE_SUPABASE_PROJECT_ID=your_project_id
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key

SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
GEMINI_API_KEY=your_gemini_api_key
```

Apply the database migration files available in the `supabase/migrations` and `drizzle/migrations` directories to configure the database.

Never commit the `.env` file or private API credentials to GitHub.

### Run the Application

```bash
bun run dev
```

### Build the Application

```bash
bun run build
```

## Deployment

The application is deployed using Cloudflare Workers, with Supabase providing cloud-based database and authentication services.

**Live Application:** https://learnwithgamification.shuklavansh13.workers.dev/

## Future Scope

- Expanded regional language support
- Offline learning and Progressive Web App support
- Mobile application development
- Advanced adaptive learning algorithms
- Improved accessibility for low-bandwidth environments
- Advanced student performance analytics
- Evaluation of learning outcomes through academic research

## Project Status

Deployed academic prototype developed for final-year project demonstration and research. Further functionality, security and performance evaluation is ongoing.

## Development Acknowledgement

The initial application was developed using Lovable, followed by configuration, customization, database integration, AI integration and cloud deployment.

## Academic Purpose

This project explores the application of artificial intelligence, gamification and personalized learning to improve digital education accessibility and student engagement in rural communities.