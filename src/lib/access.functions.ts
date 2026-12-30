import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { PRIMARY_ADMIN_EMAIL } from "./brand";

function readProviders(claims: Record<string, unknown>): string[] {
  const meta = claims["app_metadata"];
  if (!meta || typeof meta !== "object") return [];
  const providers = (meta as Record<string, unknown>)["providers"];
  return Array.isArray(providers) ? providers.filter((p): p is string => typeof p === "string") : [];
}

/**
 * Returns what the signed-in person may do, decided on the server.
 * The main administrator is recognised only by the exact e-mail arriving through Google sign-in.
 */
export const syncAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const claims = context.claims as unknown as Record<string, unknown>;
    const email = typeof claims["email"] === "string" ? claims["email"].toLowerCase() : "";
    const viaGoogle = readProviders(claims).includes("google");

    if (email === PRIMARY_ADMIN_EMAIL && viaGoogle) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: existing } = await supabaseAdmin
        .from("user_roles")
        .select("id")
        .eq("user_id", context.userId)
        .eq("role", "admin")
        .maybeSingle();
      if (!existing) {
        const { error } = await supabaseAdmin
          .from("user_roles")
          .upsert({ user_id: context.userId, role: "admin" }, { onConflict: "user_id,role" });
        if (error) throw new Error("Não foi possível validar o acesso administrativo.");
        await supabaseAdmin.from("audit_logs").insert({
          actor_id: context.userId,
          action: "admin_role_granted",
          entity: "user_roles",
          entity_id: context.userId,
          details: { reason: "primary_admin_google_sign_in" },
        });
      }
    }

    const [{ data: roles }, { data: profile }] = await Promise.all([
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
      context.supabase
        .from("profiles")
        .select("full_name, is_blocked, theme_preference")
        .eq("id", context.userId)
        .maybeSingle(),
    ]);

    return {
      isAdmin: (roles ?? []).some((r) => r.role === "admin"),
      isBlocked: profile?.is_blocked ?? false,
      fullName: profile?.full_name ?? "",
      theme: profile?.theme_preference === "dark" ? ("dark" as const) : ("glass" as const),
    };
  });
