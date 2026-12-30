import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";

export type EmailTemplate =
  | "welcome"
  | "order_created"
  | "payment_confirmed"
  | "payment_pending"
  | "payment_failed"
  | "refund_confirmed"
  | "support_reply"
  | "admin_notice";

export interface SendEmailInput {
  userId?: string | null;
  toEmail: string;
  template: EmailTemplate;
  subject: string;
  dedupeKey: string;
  title: string;
  bodyLines: string[];
  ctaLabel?: string;
  ctaPath?: string;
  payload?: Record<string, unknown>;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderBrandedEmailHtml(input: {
  title: string;
  bodyLines: string[];
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  const paragraphs = input.bodyLines
    .map((line) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#27272a;">${escapeHtml(line)}</p>`)
    .join("");
  const ctaBlock =
    input.ctaLabel && input.ctaUrl
      ? `<p style="margin:24px 0 8px;"><a href="${escapeHtml(input.ctaUrl)}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:8px;">${escapeHtml(input.ctaLabel)}</a></p>`
      : "";

  return `<!doctype html>
<html lang="pt-BR">
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e4e4e7;">
    <div style="background:#09090b;color:#fafafa;padding:22px 28px;border-bottom:2px solid #c9a227;">
      <div style="font-size:16px;font-weight:800;letter-spacing:0.06em;">EXECUTIVE ACADEMY</div>
      <div style="font-size:12px;color:#a1a1aa;margin-top:2px;">Capacitação Executiva. · KNOWLEDGE. STRATEGY. EVOLUTION.</div>
    </div>
    <div style="padding:28px;">
      <h1 style="margin:0 0 16px;font-size:20px;font-weight:800;color:#09090b;">${escapeHtml(input.title)}</h1>
      ${paragraphs}
      ${ctaBlock}
    </div>
    <div style="padding:16px 28px;background:#fafafa;border-top:1px solid #e4e4e7;font-size:12px;color:#71717a;">
      Acesse sua conta autenticada na plataforma EXECUTIVE ACADEMY para visualizar conteúdos e detalhes.
    </div>
  </div>
</body>
</html>`;
}

async function sendViaResendProvider(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ id: string | null; error: string | null }> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const resendKey = process.env["RESEND_API_KEY"];
  const from = process.env["RESEND_FROM_EMAIL"] || "EXECUTIVE ACADEMY <no-reply@executiveacademy.com.br>";

  const endpoint = lovableKey
    ? "https://connector-gateway.lovable.dev/resend/emails"
    : resendKey
      ? "https://api.resend.com/emails"
      : null;

  const authToken = lovableKey || resendKey;
  if (!endpoint || !authToken) {
    return { id: null, error: "Provedor Resend não configurado no servidor." };
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
      ...(lovableKey && resendKey ? { "X-Connection-Api-Key": resendKey } : {}),
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    return { id: null, error: `Resend HTTP ${res.status}: ${errText.slice(0, 200)}` };
  }

  const json = (await res.json().catch(() => ({}))) as { id?: string };
  return { id: json.id ?? null, error: null };
}

/** Queues an idempotent email in `email_logs` and attempts delivery via Resend. */
export async function queueAndSendEmail(input: SendEmailInput): Promise<{ queued: boolean; status: string }> {
  const { data: existing } = await supabaseAdmin
    .from("email_logs")
    .select("id, status")
    .eq("dedupe_key", input.dedupeKey)
    .maybeSingle();

  if (existing) {
    return { queued: false, status: existing.status };
  }

  const siteUrl = process.env["PUBLIC_SITE_URL"] || "";
  const ctaUrl = input.ctaPath ? (siteUrl ? `${siteUrl}${input.ctaPath}` : input.ctaPath) : undefined;
  const html = renderBrandedEmailHtml({
    title: input.title,
    bodyLines: input.bodyLines,
    ...(input.ctaLabel && ctaUrl ? { ctaLabel: input.ctaLabel, ctaUrl } : {}),
  });

  const { data: logRow, error: insertErr } = await supabaseAdmin
    .from("email_logs")
    .insert({
      user_id: input.userId ?? null,
      to_email: input.toEmail,
      template: input.template,
      subject: input.subject,
      status: "queued",
      dedupe_key: input.dedupeKey,
      attempts: 1,
      payload: {
        title: input.title,
        bodyLines: input.bodyLines,
        ctaLabel: input.ctaLabel ?? null,
        ctaPath: input.ctaPath ?? null,
        ...(input.payload ?? {}),
      } as NonNullable<Json>,
    })
    .select("id")
    .single();

  if (insertErr || !logRow) {
    return { queued: false, status: "failed" };
  }

  const result = await sendViaResendProvider({
    to: input.toEmail,
    subject: input.subject,
    html,
  });

  if (result.error) {
    await supabaseAdmin
      .from("email_logs")
      .update({ status: "failed", last_error: result.error })
      .eq("id", logRow.id);
    return { queued: true, status: "failed" };
  }

  await supabaseAdmin
    .from("email_logs")
    .update({ status: "sent", provider_message_id: result.id, last_error: null })
    .eq("id", logRow.id);

  return { queued: true, status: "sent" };
}
