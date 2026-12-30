import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const handlers = apiHandlers(
  apiPost({
    name: "deleteMobileAccount",
    input: z.object({ confirm: z.literal("EXCLUIR") }),
    output: z.object({ ok: z.boolean() }),
    handler: async ({ userId }) => {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.from("audit_logs").insert({
        actor_id: userId,
        action: "account_self_deleted",
        entity: "auth.users",
        entity_id: userId,
        details: { source: "mobile_app" },
      });
      const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (error) throw apiError(500, "Não foi possível excluir a conta neste momento.");
      return { ok: true };
    },
  }),
);

export const Route = createFileRoute("/api/public/mobile-account")({
  staticData: { sitemap: false },
  server: { handlers },
});
