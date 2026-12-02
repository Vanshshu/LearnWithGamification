import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useIsAdmin } from "@/hooks/useAuth";
import { EmptyState, LoadingState } from "@/components/ui-states";
import { Button } from "@/components/ui/button";
import { claimFirstAdmin, getAdminSetupStatus } from "@/lib/admin-setup.functions";

const adminLinks = [
  { to: "/admin", label: "Overview" },
  { to: "/admin/subjects", label: "Subjects" },
  { to: "/admin/topics", label: "Topics" },
  { to: "/admin/objectives", label: "Objectives" },
  { to: "/admin/content", label: "Content" },
  { to: "/admin/content/create", label: "New content" },
  { to: "/admin/quizzes", label: "Quizzes" },
  { to: "/admin/questions", label: "Questions" },
  { to: "/admin/badges", label: "Badges" },
  { to: "/admin/challenges", label: "Challenges" },
  { to: "/admin/ai-content", label: "AI review" },
  { to: "/admin/analytics", label: "Analytics" },
] as const;

function FirstAdminSetup() {
  const claim = useServerFn(claimFirstAdmin);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => claim(),
    onSuccess: async () => {
      toast.success("You are now the platform administrator.");
      await queryClient.invalidateQueries({ queryKey: ["is-admin"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-setup"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="surface-card mx-auto max-w-lg space-y-4 p-6 text-center">
      <p className="text-4xl">🛠️</p>
      <h2 className="text-xl font-bold">First-time setup</h2>
      <p className="text-sm text-muted-foreground">
        No administrator has been set up yet. You can make this account the platform administrator.
        This can only be done once — after that, this option disappears for everyone.
      </p>
      <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
        {mutation.isPending ? "Setting up…" : "Make me the administrator"}
      </Button>
    </div>
  );
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const { data: isAdmin, isLoading } = useIsAdmin();
  const getStatus = useServerFn(getAdminSetupStatus);
  const setup = useQuery({
    queryKey: ["admin-setup"],
    queryFn: () => getStatus(),
    enabled: isAdmin === false,
  });

  if (isLoading || (isAdmin === false && setup.isLoading))
    return <LoadingState label="Checking your access…" />;
  if (!isAdmin) {
    if (setup.data?.setupOpen) return <FirstAdminSetup />;
    return (
      <EmptyState
        icon="🔒"
        title="Admin access only"
        description="This area is for platform administrators who manage subjects, content and quizzes."
      />
    );
  }

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap gap-2">
        {adminLinks.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            activeOptions={{ exact: true }}
            activeProps={{ className: "bg-primary text-primary-foreground" }}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}

/** Head metadata helper so every admin page keeps a unique, descriptive title. */
export function adminHead(title: string, description: string) {
  return () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  });
}
