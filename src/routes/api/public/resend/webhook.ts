import { createFileRoute } from "@tanstack/react-router";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

interface ResendWebhookPayload {
  type?: string;
  data?: {
    email_id?: string;
    reason?: string;
  };
}

/**
 * Resend delivery webhook: only marks an email as `delivered` after provider confirmation.
 */
export const Route = createFileRoute("/api/public/resend/webhook")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const payload = (await request.json().catch(() => ({}))) as ResendWebhookPayload;
          const emailId = payload.data?.email_id;
          if (!emailId) return Response.json({ ok: true }, { status: 200 });

          if (payload.type === "email.delivered") {
            await supabaseAdmin
              .from("email_logs")
              .update({ status: "delivered", last_error: null })
              .eq("provider_message_id", emailId);
          } else if (payload.type === "email.bounced" || payload.type === "email.complained") {
            await supabaseAdmin
              .from("email_logs")
              .update({
                status: "failed",
                last_error: payload.data?.reason || payload.type,
              })
              .eq("provider_message_id", emailId);
          }

          return Response.json({ ok: true }, { status: 200 });
        } catch (err) {
          console.error("[Resend webhook]", err);
          return Response.json({ ok: true }, { status: 200 });
        }
      },
    },
  },
});
