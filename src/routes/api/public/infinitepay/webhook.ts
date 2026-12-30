import { createFileRoute } from "@tanstack/react-router";

import type { Json } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { applyRefund, fulfillOrder } from "@/lib/entitlements.server";
import { getPaymentGateway } from "@/lib/payment-gateway.server";

interface InfinitePayWebhookBody {
  event?: string;
  order_nsu?: string;
  transaction_nsu?: string;
  invoice_slug?: string;
  slug?: string;
  paid_amount?: number;
  amount?: number;
  capture_method?: string;
  installments?: number;
  receipt_url?: string;
  reason?: string;
}

/**
 * InfinitePay webhook receiver.
 * Never trusts the incoming payload alone: logs it idempotently to `payment_events`
 * and confirms payment status via `POST /payment_check` before unlocking access.
 */
export const Route = createFileRoute("/api/public/infinitepay/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json().catch(() => ({}))) as InfinitePayWebhookBody;
          const orderNsu = typeof body.order_nsu === "string" ? body.order_nsu : "";
          const transactionNsu = typeof body.transaction_nsu === "string" ? body.transaction_nsu : "";
          const slug = typeof body.invoice_slug === "string" ? body.invoice_slug : typeof body.slug === "string" ? body.slug : "";
          const eventType = typeof body.event === "string" ? body.event : "payment_notification";

          const dedupeKey = `infinitepay:${eventType}:${orderNsu || "none"}:${transactionNsu || slug || "none"}`;

          const { data: existingEvent } = await supabaseAdmin
            .from("payment_events")
            .select("id, processed_at")
            .eq("dedupe_key", dedupeKey)
            .maybeSingle();

          if (existingEvent?.processed_at) {
            return Response.json({ ok: true, deduplicated: true }, { status: 200 });
          }

          const { data: payment } = orderNsu
            ? await supabaseAdmin
                .from("payments")
                .select("id, order_id, status, expected_amount, checkout_slug")
                .eq("gateway_order_nsu", orderNsu)
                .maybeSingle()
            : { data: null };

          const { data: eventRow } = await supabaseAdmin
            .from("payment_events")
            .upsert(
              {
                payment_id: payment?.id ?? null,
                order_id: payment?.order_id ?? null,
                gateway: "infinitepay",
                event_type: eventType,
                dedupe_key: dedupeKey,
                payload: body as NonNullable<Json>,
              },
              { onConflict: "dedupe_key" },
            )
            .select("id")
            .single();

          if (!payment || !orderNsu) {
            if (eventRow) {
              await supabaseAdmin
                .from("payment_events")
                .update({ processed_at: new Date().toISOString(), processing_result: "ignored_unknown_order" })
                .eq("id", eventRow.id);
            }
            return Response.json({ ok: true }, { status: 200 });
          }

          // Refund event (InfinitePay sends `refunded` for card refunds)
          if (eventType === "refunded") {
            const { data: existingRefund } = await supabaseAdmin
              .from("refunds")
              .select("id")
              .eq("payment_id", payment.id)
              .eq("status", "confirmed")
              .maybeSingle();

            let refundId = existingRefund?.id;
            if (!refundId) {
              const { data: createdRefund } = await supabaseAdmin
                .from("refunds")
                .insert({
                  payment_id: payment.id,
                  order_id: payment.order_id,
                  amount: Number(payment.expected_amount),
                  is_full: true,
                  order_item_ids: [],
                  reason: body.reason || "Reembolso confirmado pelo gateway InfinitePay",
                  status: "confirmed",
                  confirmed_at: new Date().toISOString(),
                })
                .select("id")
                .single();
              refundId = createdRefund?.id;
            }
            if (refundId) {
              await applyRefund(refundId);
            }
            if (eventRow) {
              await supabaseAdmin
                .from("payment_events")
                .update({ processed_at: new Date().toISOString(), processing_result: "refund_applied" })
                .eq("id", eventRow.id);
            }
            return Response.json({ ok: true }, { status: 200 });
          }

          // Payment confirmation: MUST verify via InfinitePay /payment_check
          const effectiveSlug = slug || payment.checkout_slug || "";
          if (!transactionNsu || !effectiveSlug) {
            if (eventRow) {
              await supabaseAdmin
                .from("payment_events")
                .update({ processed_at: new Date().toISOString(), processing_result: "missing_check_params" })
                .eq("id", eventRow.id);
            }
            return Response.json({ ok: true }, { status: 200 });
          }

          const gateway = getPaymentGateway();
          const check = await gateway.checkPayment({
            orderNsu,
            transactionNsu,
            slug: effectiveSlug,
          });

          if (check.success && check.paid) {
            const nowIso = new Date().toISOString();
            const paidAmount =
              check.paidAmountCents !== null ? check.paidAmountCents / 100 : Number(payment.expected_amount);
            const expectedCents = Math.round(Number(payment.expected_amount) * 100);
            const verifiedAmountCents = check.amountCents ?? check.paidAmountCents ?? expectedCents;

            // Ensure checked amount covers at least expected order amount (installment fees may make paidAmountCents higher)
            if (verifiedAmountCents + 1 < expectedCents) {
              if (eventRow) {
                await supabaseAdmin
                  .from("payment_events")
                  .update({
                    processed_at: nowIso,
                    processing_result: "amount_mismatch",
                    error: `Expected >= ${expectedCents} cents, got ${verifiedAmountCents}`,
                  })
                  .eq("id", eventRow.id);
              }
              return Response.json({ ok: true }, { status: 200 });
            }

            await Promise.all([
              supabaseAdmin
                .from("payments")
                .update({
                  status: "paid",
                  transaction_nsu: transactionNsu,
                  checkout_slug: effectiveSlug,
                  paid_amount: paidAmount,
                  installments: check.installments,
                  capture_method: check.captureMethod ?? body.capture_method ?? null,
                  receipt_url: check.receiptUrl ?? body.receipt_url ?? null,
                  confirmed_at: nowIso,
                })
                .eq("id", payment.id),
              supabaseAdmin
                .from("orders")
                .update({
                  status: "paid",
                  payment_method: check.captureMethod ?? body.capture_method ?? null,
                  paid_at: nowIso,
                })
                .eq("id", payment.order_id),
            ]);

            // Record coupon redemption & clear user cart
            const { data: orderRow } = await supabaseAdmin
              .from("orders")
              .select("user_id, coupon_id")
              .eq("id", payment.order_id)
              .maybeSingle();

            if (orderRow) {
              if (orderRow.coupon_id) {
                await supabaseAdmin
                  .from("coupon_redemptions")
                  .upsert(
                    { coupon_id: orderRow.coupon_id, user_id: orderRow.user_id, order_id: payment.order_id },
                    { onConflict: "order_id", ignoreDuplicates: true },
                  );
              }
              const { data: cart } = await supabaseAdmin
                .from("carts")
                .select("id")
                .eq("user_id", orderRow.user_id)
                .maybeSingle();
              if (cart) {
                await supabaseAdmin.from("cart_items").delete().eq("cart_id", cart.id);
                await supabaseAdmin.from("carts").update({ coupon_code: null }).eq("id", cart.id);
              }
            }

            await fulfillOrder(payment.order_id);

            if (eventRow) {
              await supabaseAdmin
                .from("payment_events")
                .update({ processed_at: nowIso, processing_result: "paid_fulfilled" })
                .eq("id", eventRow.id);
            }
          } else if (eventRow) {
            await supabaseAdmin
              .from("payment_events")
              .update({ processed_at: new Date().toISOString(), processing_result: "check_not_paid" })
              .eq("id", eventRow.id);
          }

          return Response.json({ ok: true }, { status: 200 });
        } catch (err) {
          console.error("[InfinitePay webhook]", err);
          return Response.json({ ok: true }, { status: 200 });
        }
      },
    },
  },
});
