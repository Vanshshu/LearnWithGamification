import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Shared read queries (RLS keeps every learner scoped to their own rows). */

export const subjectsQuery = () =>
  queryOptions({
    queryKey: ["subjects"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subjects")
        .select("*")
        .eq("is_published", true)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

export const subjectQuery = (subjectId: string) =>
  queryOptions({
    queryKey: ["subject", subjectId],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subjects")
        .select("*, topics(*, quizzes(id, status))")
        .eq("id", subjectId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const topicsQuery = () =>
  queryOptions({
    queryKey: ["topics"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("topics")
        .select("*, subjects(name, icon, color)")
        .eq("is_published", true)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

export const topicQuery = (topicId: string) =>
  queryOptions({
    queryKey: ["topic", topicId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("topics")
        .select(
          "*, subjects(id, name, icon, color), learning_objectives(id, objective, sort_order), learning_contents(id, title, difficulty, estimated_minutes, status, source), quizzes(id, title, difficulty, passing_score, status)",
        )
        .eq("id", topicId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const progressQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["progress", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("progress")
        .select("*, topics(id, title, subject_id, subjects(name, icon))")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const attemptsQuery = (userId: string | undefined, limit = 5) =>
  queryOptions({
    queryKey: ["attempts", userId, limit],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quiz_attempts")
        .select("*, topics(title), quizzes(title)")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return data;
    },
  });

export const streakQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["streak", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("streaks").select("*").maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const badgesQuery = () =>
  queryOptions({
    queryKey: ["badges"],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from("badges").select("*").order("created_at");
      if (error) throw error;
      return data;
    },
  });

export const achievementsQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["achievements", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("achievements")
        .select("*, badges(*)")
        .order("earned_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const challengesQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["challenges", userId],
    enabled: !!userId,
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const [{ data: challenges, error }, { data: progressRows, error: progressError }] = await Promise.all([
        supabase.from("challenges").select("*").eq("is_active", true).order("created_at"),
        supabase.from("challenge_progress").select("*").eq("day", today),
      ]);
      if (error) throw error;
      if (progressError) throw progressError;
      return (challenges ?? []).map((challenge) => ({
        ...challenge,
        progress: (progressRows ?? []).find((row) => row.challenge_id === challenge.id) ?? null,
      }));
    },
  });

export const recommendationsQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["recommendations", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("recommendations")
        .select("*, topics(id, title, subject_id, subjects(name, icon))")
        .eq("is_dismissed", false)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    },
  });

export const notificationsQuery = (userId: string | undefined) =>
  queryOptions({
    queryKey: ["notifications", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });

export const contentQuery = (contentId: string) =>
  queryOptions({
    queryKey: ["content", contentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("learning_contents")
        .select("*, topics(id, title, subject_id, subjects(id, name, icon))")
        .eq("id", contentId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

/** All published quizzes with their topic and subject, for the Quizzes page. */
export const allQuizzesQuery = () =>
  queryOptions({
    queryKey: ["all-quizzes"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quizzes")
        .select("id, title, difficulty, passing_score, time_limit_seconds, topics!inner(id, title, is_published, subjects!inner(id, name, icon, sort_order))")
        .eq("status", "PUBLISHED")
        .eq("topics.is_published", true);
      if (error) throw error;
      return data;
    },
  });
