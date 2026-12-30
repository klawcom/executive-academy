import { defineTool } from "@lovable.dev/mcp-js";

import { PRODUCT_SUMMARY, toSummary } from "../../catalog.server";
import { toProductJson } from "../product-json";
import { caller, failure, NOT_AUTHENTICATED } from "../supabase";

export default defineTool({
  name: "list_my_library",
  title: "Meus cursos e e-books",
  description: "Lista os cursos e e-books que a pessoa conectada comprou e tem liberados, com a data de liberação.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    const who = caller(ctx);
    if (!who) return NOT_AUTHENTICATED;
    const { data, error } = await who.db
      .from("entitlements")
      .select(`product_id, granted_at, product:products(${PRODUCT_SUMMARY})`)
      .eq("user_id", who.userId)
      .eq("access_status", "active")
      .order("granted_at", { ascending: false })
      .limit(500);
    if (error) return failure("Não foi possível consultar seus conteúdos.");
    const seen = new Set<string>();
    const items = [];
    for (const row of data ?? []) {
      const raw = row.product as unknown as Parameters<typeof toSummary>[0] | null;
      if (!raw || seen.has(raw.id)) continue;
      seen.add(raw.id);
      const product = toProductJson(toSummary(raw));
      items.push({
        ...product,
        grantedAt: row.granted_at,
        accessPath: product.type === "ebook" ? `/conta/ebook/${product.id}` : `/conta/curso/${product.id}`,
      });
    }
    return { content: [{ type: "text", text: JSON.stringify(items) }], structuredContent: { items } };
  },
});
