import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { calculateCartTotals, validateCouponForCart, type CouponInput } from "./pricing";

async function loadCouponByCode(
  db: any,
  code: string,
  userId: string,
): Promise<{ coupon: CouponInput | null; error: string | null }> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { coupon: null, error: null };

  const { data: row } = await db.from("coupons").select("*").eq("code", normalized).maybeSingle();
  if (!row) return { coupon: null, error: "Cupom não encontrado." };

  const [totalRes, userRes] = await Promise.all([
    db.from("coupon_redemptions").select("id", { count: "exact", head: true }).eq("coupon_id", row.id),
    db
      .from("coupon_redemptions")
      .select("id", { count: "exact", head: true })
      .eq("coupon_id", row.id)
      .eq("user_id", userId),
  ]);

  return {
    coupon: {
      id: row.id,
      code: row.code,
      type: row.type as "percent" | "fixed",
      value: Number(row.value),
      startsAt: row.starts_at,
      expiresAt: row.expires_at,
      maxRedemptions: row.max_redemptions,
      totalRedemptions: totalRes.count ?? 0,
      maxPerUser: row.max_per_user,
      userRedemptions: userRes.count ?? 0,
      minOrderAmount: row.min_order_amount !== null ? Number(row.min_order_amount) : null,
      eligibleProductIds: row.eligible_product_ids ?? [],
      isActive: row.is_active,
    },
    error: null,
  };
}

export const getCartDetails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: cart } = await db
      .from("carts")
      .select("id, coupon_code")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!cart) {
      return {
        items: [],
        ownedProductIds: [] as string[],
        couponCode: null as string | null,
        couponError: null as string | null,
        subtotal: 0,
        discountTotal: 0,
        total: 0,
      };
    }

    const { data: cartItems } = await db
      .from("cart_items")
      .select("product_id, product:products(id, title, slug, type, cover_url, price, promo_price, status, published_at)")
      .eq("cart_id", cart.id)
      .order("created_at");

    const now = new Date();
    const liveProducts = (cartItems ?? []).flatMap((ci) => {
      const p = ci.product as unknown as {
        id: string;
        title: string;
        slug: string;
        type: string;
        cover_url: string | null;
        price: number;
        promo_price: number | null;
        status: string;
        published_at: string | null;
      } | null;
      if (!p) return [];
      const isLive =
        (p.status === "published" && (!p.published_at || new Date(p.published_at) <= now)) ||
        (p.status === "scheduled" && p.published_at && new Date(p.published_at) <= now);
      return isLive ? [p] : [];
    });

    const productIds = liveProducts.map((p) => p.id);
    const { data: ownedRows } =
      productIds.length > 0
        ? await db
            .from("entitlements")
            .select("product_id")
            .eq("user_id", context.userId)
            .eq("access_status", "active")
            .in("product_id", productIds)
        : { data: [] };
    const ownedProductIds = Array.from(new Set((ownedRows ?? []).map((r) => r.product_id)));

    let coupon: CouponInput | null = null;
    let couponError: string | null = null;
    if (cart.coupon_code) {
      const loaded = await loadCouponByCode(db, cart.coupon_code, context.userId);
      if (loaded.error) {
        couponError = loaded.error;
      } else if (loaded.coupon) {
        const preTotals = calculateCartTotals(liveProducts, null);
        const validationError = validateCouponForCart(loaded.coupon, preTotals.items);
        if (validationError) couponError = validationError;
        else coupon = loaded.coupon;
      }
    }

    const totals = calculateCartTotals(liveProducts, coupon);
    return {
      items: totals.items.map((it) => {
        const raw = liveProducts.find((p) => p.id === it.productId);
        return {
          ...it,
          slug: raw?.slug ?? "",
          alreadyOwned: ownedProductIds.includes(it.productId),
        };
      }),
      ownedProductIds,
      couponCode: coupon ? coupon.code : cart.coupon_code,
      couponError,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      total: totals.total,
    };
  });

export const cartDetailsQuery = queryOptions({
  queryKey: ["cart", "details"],
  queryFn: () => getCartDetails(),
});

export const applyCartCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ code: z.string().max(40) }).parse(data))
  .handler(async ({ context, data }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const code = data.code.trim().toUpperCase();

    const { data: cart } = await db.from("carts").select("id").eq("user_id", context.userId).maybeSingle();
    if (!cart) throw new Error("Seu carrinho está vazio.");

    if (!code) {
      await db.from("carts").update({ coupon_code: null }).eq("id", cart.id).throwOnError();
      return { applied: false };
    }

    const loaded = await loadCouponByCode(db, code, context.userId);
    if (loaded.error || !loaded.coupon) throw new Error(loaded.error || "Cupom inválido.");

    await db.from("carts").update({ coupon_code: loaded.coupon.code }).eq("id", cart.id).throwOnError();
    return { applied: true, code: loaded.coupon.code };
  });

export const createCheckoutOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        paymentMethod: z.enum(["pix", "card"]).default("card"),
      })
      .optional()
      .default({ paymentMethod: "card" })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { getPaymentGateway } = await import("./payment-gateway.server");

    const { data: profile } = await db
      .from("profiles")
      .select("full_name, email, is_blocked")
      .eq("id", context.userId)
      .maybeSingle();
    if (profile?.is_blocked) {
      throw new Error("Sua conta está bloqueada e não pode realizar compras.");
    }

    const { data: cart } = await db
      .from("carts")
      .select("id, coupon_code")
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!cart) throw new Error("Seu carrinho está vazio.");

    const { data: cartItems } = await db
      .from("cart_items")
      .select("product_id, product:products(id, title, type, cover_url, price, promo_price, status, published_at)")
      .eq("cart_id", cart.id);

    const now = new Date();
    const liveProducts = (cartItems ?? []).flatMap((ci) => {
      const p = ci.product as unknown as {
        id: string;
        title: string;
        type: string;
        cover_url: string | null;
        price: number;
        promo_price: number | null;
        status: string;
        published_at: string | null;
      } | null;
      if (!p) return [];
      const isLive =
        (p.status === "published" && (!p.published_at || new Date(p.published_at) <= now)) ||
        (p.status === "scheduled" && p.published_at && new Date(p.published_at) <= now);
      return isLive ? [p] : [];
    });

    if (liveProducts.length === 0) {
      throw new Error("Nenhum produto disponível no carrinho.");
    }

    let coupon: CouponInput | null = null;
    if (cart.coupon_code) {
      const loaded = await loadCouponByCode(db, cart.coupon_code, context.userId);
      if (loaded.coupon) {
        const preTotals = calculateCartTotals(liveProducts, null);
        if (!validateCouponForCart(loaded.coupon, preTotals.items)) {
          coupon = loaded.coupon;
        }
      }
    }

    const pixDiscountPercent = data.paymentMethod === "pix" ? 20 : 0;
    const totals = calculateCartTotals(liveProducts, coupon, pixDiscountPercent);

    // Resolve bundle snapshots for any combo in the order
    const bundleIds = liveProducts.filter((p) => p.type === "bundle").map((p) => p.id);
    const bundleSnapshotMap = new Map<string, string[]>();
    if (bundleIds.length > 0) {
      const { data: bundles } = await db.from("bundles").select("id, product_id").in("product_id", bundleIds);
      const bIds = (bundles ?? []).map((b) => b.id);
      if (bIds.length > 0) {
        const { data: bItems } = await db.from("bundle_items").select("bundle_id, product_id").in("bundle_id", bIds);
        const prodByBundleId = new Map((bundles ?? []).map((b) => [b.id, b.product_id]));
        for (const bi of bItems ?? []) {
          const parentProdId = prodByBundleId.get(bi.bundle_id);
          if (!parentProdId) continue;
          const arr = bundleSnapshotMap.get(parentProdId) ?? [];
          arr.push(bi.product_id);
          bundleSnapshotMap.set(parentProdId, arr);
        }
      }
    }

    const { data: order, error: orderErr } = await db
      .from("orders")
      .insert({
        user_id: context.userId,
        status: "pending",
        subtotal: totals.subtotal,
        discount_total: totals.discountTotal,
        total: totals.total,
        currency: "BRL",
        coupon_id: coupon?.id ?? null,
        coupon_code: coupon?.code ?? null,
        payment_method: data.paymentMethod,
      })
      .select("id, order_number")
      .single();

    if (orderErr || !order) throw new Error("Não foi possível criar o pedido.");

    await db
      .from("order_items")
      .insert(
        totals.items.map((it) => ({
          order_id: order.id,
          product_id: it.productId,
          title_snapshot: it.title,
          type_snapshot: it.type,
          cover_snapshot: it.coverUrl,
          list_price: it.listPrice,
          unit_price: it.unitPrice,
          quantity: 1,
          discount_amount: it.discountAmount,
          line_total: it.lineTotal,
          bundle_snapshot: it.type === "bundle" ? (bundleSnapshotMap.get(it.productId) ?? []) : null,
        })),
      )
      .throwOnError();

    const orderNsu = crypto.randomUUID();
    const { data: payment, error: payErr } = await db
      .from("payments")
      .insert({
        order_id: order.id,
        gateway: "infinitepay",
        status: "pending",
        expected_amount: totals.total,
        currency: "BRL",
        gateway_order_nsu: orderNsu,
      })
      .select("id")
      .single();

    if (payErr || !payment) throw new Error("Não foi possível iniciar o registro de pagamento.");

    const gateway = getPaymentGateway();
    if (!gateway.isConfigured()) {
      return {
        orderId: order.id,
        orderNumber: order.order_number,
        gatewayConfigured: false,
        checkoutUrl: null as string | null,
      };
    }

    const req = getRequest();
    const origin = req ? new URL(req.url).origin : "";
    const link = await gateway.createCheckoutLink({
      orderNsu,
      items: totals.items.map((it) => ({
        quantity: 1,
        priceCents: Math.max(1, Math.round(it.lineTotal * 100)),
        description: it.title,
      })),
      redirectUrl: `${origin}/pedido/${order.id}`,
      webhookUrl: `${origin}/api/public/infinitepay/webhook`,
      customer: {
        name: profile?.full_name || undefined,
        email: profile?.email || undefined,
      },
    });

    await Promise.all([
      db
        .from("payments")
        .update({
          status: "awaiting_payment",
          checkout_url: link.checkoutUrl,
          checkout_slug: link.slug,
        })
        .eq("id", payment.id),
      db.from("orders").update({ status: "awaiting_payment" }).eq("id", order.id),
    ]);

    return {
      orderId: order.id,
      orderNumber: order.order_number,
      gatewayConfigured: true,
      checkoutUrl: link.checkoutUrl,
    };
  });

export const getOrderStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ orderId: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => {
    const { data: order } = await context.supabase
      .from("orders")
      .select(
        "id, order_number, status, subtotal, discount_total, total, currency, paid_at, canceled_at, created_at, order_items(id, title_snapshot, type_snapshot, line_total), payments(status, checkout_url, capture_method, installments)",
      )
      .eq("id", data.orderId)
      .eq("user_id", context.userId)
      .maybeSingle();

    return order ?? null;
  });

export const orderStatusQuery = (orderId: string) =>
  queryOptions({
    queryKey: ["order", "status", orderId],
    queryFn: () => getOrderStatus({ data: { orderId } }),
  });

/**
 * Server-side payment check using InfinitePay /payment_check.
 * Never unlocks products from the browser return URL alone; always confirms with InfinitePay.
 */
export const verifyOrderPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        orderId: z.string().uuid(),
        transactionNsu: z.string().max(120).optional(),
        slug: z.string().max(120).optional(),
      })
      .parse(data),
  )
  .handler(async ({ context, data }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { getPaymentGateway } = await import("./payment-gateway.server");
    const { confirmPaidOrder, fulfillOrder } = await import("./entitlements.server");

    const { data: order } = await db
      .from("orders")
      .select("id, user_id, status")
      .eq("id", data.orderId)
      .eq("user_id", context.userId)
      .maybeSingle();

    if (!order) return { status: "not_found" };
    if (order.status === "paid") {
      await fulfillOrder(order.id);
      return { status: "paid" };
    }

    const { data: payment } = await db
      .from("payments")
      .select("id, gateway_order_nsu, transaction_nsu, checkout_slug, expected_amount")
      .eq("order_id", order.id)
      .maybeSingle();

    if (!payment) return { status: order.status };

    const txNsu = data.transactionNsu?.trim() || payment.transaction_nsu || "";
    const slug = data.slug?.trim() || payment.checkout_slug || "";
    if (!txNsu || !slug) return { status: order.status };

    const gateway = getPaymentGateway();
    if (!gateway.isConfigured()) return { status: order.status };

    const check = await gateway.checkPayment({
      orderNsu: payment.gateway_order_nsu,
      transactionNsu: txNsu,
      slug,
    });

    if (!check.success || !check.paid) {
      return { status: order.status };
    }

    const expectedCents = Math.round(Number(payment.expected_amount) * 100);
    const verifiedCents = check.amountCents ?? check.paidAmountCents ?? expectedCents;
    if (verifiedCents + 1 < expectedCents) {
      return { status: order.status };
    }

    const paidAmount = check.paidAmountCents !== null ? check.paidAmountCents / 100 : Number(payment.expected_amount);
    await confirmPaidOrder({
      paymentId: payment.id,
      orderId: order.id,
      transactionNsu: txNsu,
      slug,
      paidAmount,
      installments: check.installments,
      captureMethod: check.captureMethod,
      receiptUrl: check.receiptUrl,
    });

    return { status: "paid" };
  });
