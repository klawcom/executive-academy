import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { queueAndSendEmail } from "./email.server";

/**
 * Shared idempotent confirmation of a verified payment (used by both InfinitePay webhook and server-side payment_check).
 */
export async function confirmPaidOrder(params: {
  paymentId: string;
  orderId: string;
  transactionNsu: string;
  slug: string;
  paidAmount: number;
  installments: number | null;
  captureMethod: string | null;
  receiptUrl: string | null;
}): Promise<{ granted: number }> {
  const nowIso = new Date().toISOString();
  await Promise.all([
    supabaseAdmin
      .from("payments")
      .update({
        status: "paid",
        transaction_nsu: params.transactionNsu,
        checkout_slug: params.slug,
        paid_amount: params.paidAmount,
        installments: params.installments,
        capture_method: params.captureMethod,
        receipt_url: params.receiptUrl,
        confirmed_at: nowIso,
      })
      .eq("id", params.paymentId),
    supabaseAdmin
      .from("orders")
      .update({
        status: "paid",
        payment_method: params.captureMethod,
        paid_at: nowIso,
      })
      .eq("id", params.orderId),
  ]);

  const { data: orderRow } = await supabaseAdmin
    .from("orders")
    .select("user_id, coupon_id")
    .eq("id", params.orderId)
    .maybeSingle();

  if (orderRow) {
    if (orderRow.coupon_id) {
      await supabaseAdmin
        .from("coupon_redemptions")
        .upsert(
          { coupon_id: orderRow.coupon_id, user_id: orderRow.user_id, order_id: params.orderId },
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

  return fulfillOrder(params.orderId);
}

export interface EntitlementTarget {
  userId: string;
  productId: string;
  orderId: string;
  orderItemId: string;
  source: "purchase" | "bundle";
}

/** Pure helper: expands an order item (single product or bundle) into entitlement rows. */
export function resolveEntitlementTargets(params: {
  userId: string;
  orderId: string;
  orderItemId: string;
  productId: string | null;
  typeSnapshot: string;
  bundleProductIds: string[];
}): EntitlementTarget[] {
  if (params.typeSnapshot === "bundle") {
    return Array.from(new Set(params.bundleProductIds)).map((pid) => ({
      userId: params.userId,
      productId: pid,
      orderId: params.orderId,
      orderItemId: params.orderItemId,
      source: "bundle" as const,
    }));
  }
  if (!params.productId) return [];
  return [
    {
      userId: params.userId,
      productId: params.productId,
      orderId: params.orderId,
      orderItemId: params.orderItemId,
      source: "purchase" as const,
    },
  ];
}

/** Pure helper: selects only active entitlements belonging to the refunded order / items. */
export function selectEntitlementsToRevoke<
  T extends { id: string; order_id: string | null; order_item_id: string | null; access_status: string },
>(entitlements: T[], orderId: string, isFull: boolean, refundedItemIds: string[]): T[] {
  const itemSet = new Set(refundedItemIds);
  return entitlements.filter((e) => {
    if (e.access_status !== "active") return false;
    if (e.order_id !== orderId) return false;
    if (isFull) return true;
    return e.order_item_id !== null && itemSet.has(e.order_item_id);
  });
}

/**
 * Idempotent order fulfillment: grants lifetime entitlements for direct purchases and combo items.
 * Only runs when the order is confirmed as `paid`.
 */
export async function fulfillOrder(orderId: string): Promise<{ granted: number }> {
  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id, user_id, order_number, status")
    .eq("id", orderId)
    .maybeSingle();

  if (!order || order.status !== "paid") {
    return { granted: 0 };
  }

  const { data: items } = await supabaseAdmin
    .from("order_items")
    .select("id, product_id, type_snapshot, bundle_snapshot")
    .eq("order_id", order.id);

  const targets: EntitlementTarget[] = [];
  for (const item of items ?? []) {
    let bundleProductIds: string[] = [];
    if (item.type_snapshot === "bundle") {
      if (Array.isArray(item.bundle_snapshot)) {
        bundleProductIds = item.bundle_snapshot.filter((v): v is string => typeof v === "string");
      } else if (item.product_id) {
        const { data: bundle } = await supabaseAdmin
          .from("bundles")
          .select("id")
          .eq("product_id", item.product_id)
          .maybeSingle();
        if (bundle) {
          const { data: bItems } = await supabaseAdmin
            .from("bundle_items")
            .select("product_id")
            .eq("bundle_id", bundle.id);
          bundleProductIds = (bItems ?? []).map((b) => b.product_id);
        }
      }
    }

    targets.push(
      ...resolveEntitlementTargets({
        userId: order.user_id,
        orderId: order.id,
        orderItemId: item.id,
        productId: item.product_id,
        typeSnapshot: item.type_snapshot,
        bundleProductIds,
      }),
    );
  }

  if (targets.length > 0) {
    const { data: existing } = await supabaseAdmin
      .from("entitlements")
      .select("product_id, order_item_id")
      .eq("order_id", order.id);

    const existingKeys = new Set(
      (existing ?? []).map((e) => `${e.product_id}:${e.order_item_id ?? ""}`),
    );
    const missing = targets.filter((t) => !existingKeys.has(`${t.productId}:${t.orderItemId}`));

    if (missing.length > 0) {
      const { error: insertErr } = await supabaseAdmin.from("entitlements").insert(
        missing.map((t) => ({
          user_id: t.userId,
          product_id: t.productId,
          order_id: t.orderId,
          order_item_id: t.orderItemId,
          source: t.source,
          access_status: "active",
        })),
      );
      if (insertErr && insertErr.code !== "23505") {
        throw insertErr;
      }
    }
  }

  await supabaseAdmin
    .from("notifications")
    .upsert(
      {
        user_id: order.user_id,
        type: "order_paid",
        title: `Pedido ${order.order_number} confirmado`,
        body: "Seu acesso vitalício aos conteúdos adquiridos já está liberado.",
        link: "/conta",
        dedupe_key: `order_paid_${order.id}`,
      },
      { onConflict: "dedupe_key", ignoreDuplicates: true },
    );

  const { data: student } = await supabaseAdmin
    .from("profiles")
    .select("email, full_name")
    .eq("id", order.user_id)
    .maybeSingle();
  if (student?.email) {
    await queueAndSendEmail({
      userId: order.user_id,
      toEmail: student.email,
      template: "payment_confirmed",
      subject: `Pagamento confirmado — Pedido ${order.order_number} — EXECUTIVE ACADEMY`,
      dedupeKey: `payment_confirmed_${order.id}`,
      title: `Pedido ${order.order_number} confirmado`,
      bodyLines: [
        `Olá${student.full_name ? `, ${student.full_name}` : ""}.`,
        "Seu pagamento foi confirmado e seu acesso vitalício já está liberado na plataforma.",
        "Acesse sua conta para assistir aos cursos ou ler seus e-books.",
      ],
      ctaLabel: "Acessar minha conta",
      ctaPath: "/conta",
    });
  }

  return { granted: targets.length };
}

/**
 * Applies a confirmed refund: revokes only entitlements linked to the refunded order/items,
 * preserving active entitlements from any other purchase or manual grant.
 */
export async function applyRefund(refundId: string): Promise<{ revoked: number }> {
  const { data: refund } = await supabaseAdmin
    .from("refunds")
    .select("*")
    .eq("id", refundId)
    .maybeSingle();

  if (!refund || refund.status !== "confirmed") {
    return { revoked: 0 };
  }

  const { data: ents } = await supabaseAdmin
    .from("entitlements")
    .select("id, order_id, order_item_id, access_status")
    .eq("order_id", refund.order_id)
    .eq("access_status", "active");

  const toRevoke = selectEntitlementsToRevoke(
    ents ?? [],
    refund.order_id,
    refund.is_full,
    refund.order_item_ids ?? [],
  );

  const nowIso = new Date().toISOString();
  if (toRevoke.length > 0) {
    await supabaseAdmin
      .from("entitlements")
      .update({
        access_status: "revoked",
        revoked_at: nowIso,
        revocation_reason: refund.reason || "Reembolso confirmado",
      })
      .in(
        "id",
        toRevoke.map((e) => e.id),
      )
      .throwOnError();
  }

  if (refund.is_full) {
    await supabaseAdmin.from("order_items").update({ refunded_at: nowIso }).eq("order_id", refund.order_id).is("refunded_at", null);
  } else if ((refund.order_item_ids ?? []).length > 0) {
    await supabaseAdmin
      .from("order_items")
      .update({ refunded_at: nowIso })
      .in("id", refund.order_item_ids)
      .is("refunded_at", null);
  }

  const nextStatus = refund.is_full ? "refunded" : "partially_refunded";
  await Promise.all([
    supabaseAdmin.from("orders").update({ status: nextStatus }).eq("id", refund.order_id),
    supabaseAdmin.from("payments").update({ status: nextStatus }).eq("id", refund.payment_id),
  ]);

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("user_id, order_number")
    .eq("id", refund.order_id)
    .maybeSingle();

  if (order) {
    await supabaseAdmin.from("notifications").upsert(
      {
        user_id: order.user_id,
        type: "refund_confirmed",
        title: `Reembolso processado — Pedido ${order.order_number}`,
        body: "O reembolso foi confirmado e os acessos correspondentes foram atualizados.",
        link: "/conta/compras",
        dedupe_key: `refund_confirmed_${refund.id}`,
      },
      { onConflict: "dedupe_key", ignoreDuplicates: true },
    );

    const { data: student } = await supabaseAdmin
      .from("profiles")
      .select("email, full_name")
      .eq("id", order.user_id)
      .maybeSingle();
    if (student?.email) {
      await queueAndSendEmail({
        userId: order.user_id,
        toEmail: student.email,
        template: "refund_confirmed",
        subject: `Reembolso confirmado — Pedido ${order.order_number} — EXECUTIVE ACADEMY`,
        dedupeKey: `refund_confirmed_${refund.id}`,
        title: `Reembolso do pedido ${order.order_number}`,
        bodyLines: [
          `Olá${student.full_name ? `, ${student.full_name}` : ""}.`,
          "Confirmamos o processamento do reembolso referente ao seu pedido.",
          "Os acessos correspondentes aos itens reembolsados foram atualizados.",
        ],
        ctaLabel: "Ver minhas compras",
        ctaPath: "/conta/compras",
      });
    }
  }

  return { revoked: toRevoke.length };
}
