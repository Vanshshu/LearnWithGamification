/**
 * All user-facing UI strings live here so Hindi (hi) and Odia (or) can be
 * added later without touching components.
 */
export const APP_NAME = "Gamified Learning Platform For Rural Education";
export const APP_SHORT = "Learn & Level Up";

export const en = {
  nav: {
    dashboard: "Dashboard",
    subjects: "Subjects",
    quizzes: "Quizzes",
    progress: "Progress",
    achievements: "Achievements",
    challenges: "Challenges",
    recommendations: "For You",
    aiTutor: "AI Tutor",
    notifications: "Notifications",
    profile: "Profile",
    settings: "Settings",
    admin: "Admin",
    logout: "Log out",
  },
  common: {
    loading: "Loading…",
    empty: "Nothing here yet.",
    error: "Something went wrong.",
    retry: "Try again",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    create: "Create",
    edit: "Edit",
    next: "Next",
    previous: "Previous",
  },
  auth: {
    login: "Log in",
    signup: "Create account",
    forgot: "Forgot password",
  },
} as const;

export type Strings = typeof en;
export const t = en;

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी (coming soon)" },
  { code: "or", label: "ଓଡ଼ିଆ (coming soon)" },
] as const;
