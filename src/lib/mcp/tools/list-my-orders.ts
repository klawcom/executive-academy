import { defineTool } from "@lovable.dev/mcp-js";

import { caller, failure, NOT_AUTHENTICATED } from "../supabase";

export default defineTool({
  name: "list_my_orders",
  title: "Minhas compras",
  description: "Lista os pedidos da pessoa conectada, com situação, valores e itens de cada pedido.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    const who = caller(ctx);
    if (!who) return NOT_AUTHENTICATED;
    const { data, error } = await who.db
      .from("orders")
      .select(
        "id, order_number, status, subtotal, discount_total, total, currency, coupon_code, payment_method, paid_at, created_at, order_items(title_snapshot, type_snapshot, unit_price, quantity, line_total, refunded_at)",
      )
      .eq("user_id", who.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) return failure("Não foi possível consultar suas compras.");
    const orders = (data ?? []).map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      status: o.status,
      subtotal: Number(o.subtotal),
      discountTotal: Number(o.discount_total),
      total: Number(o.total),
      currency: o.currency,
      couponCode: o.coupon_code,
      paymentMethod: o.payment_method,
      paidAt: o.paid_at,
      createdAt: o.created_at,
      items: (Array.isArray(o.order_items) ? o.order_items : []).map((it) => ({
        title: it.title_snapshot,
        type: it.type_snapshot,
        unitPrice: Number(it.unit_price),
        quantity: it.quantity,
        lineTotal: Number(it.line_total),
        refundedAt: it.refunded_at,
      })),
    }));
    return { content: [{ type: "text", text: JSON.stringify(orders) }], structuredContent: { orders } };
  },
});
