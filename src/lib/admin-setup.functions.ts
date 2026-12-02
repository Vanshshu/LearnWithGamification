import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** True when the platform has no administrator yet (setup still open). */
export const getAdminSetupStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("admin_exists");
    if (error) throw new Error("Could not check setup status");
    return { setupOpen: !data };
  });

/**
 * One-time setup: makes the signed-in user the first admin.
 * The database function locks and re-checks, so it only ever succeeds once.
 */
export const claimFirstAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("claim_first_admin", { _user_id: context.userId });
    if (error) throw new Error("Setup failed. Please try again.");
    if (!data) throw new Error("An administrator already exists. Setup is closed.");
    return { ok: true };
  });
