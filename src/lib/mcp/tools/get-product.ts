import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { getProductDetail } from "../../catalog.server";
import { toProductJson } from "../product-json";
import { caller, failure, NOT_AUTHENTICATED } from "../supabase";

export default defineTool({
  name: "get_product",
  title: "Ver produto",
  description:
    "Mostra os detalhes de um produto publicado: descrição, conteúdo incluído, módulos e aulas do curso, itens do combo e se a pessoa conectada já tem acesso.",
  inputSchema: {
    slug: z.string().min(1).max(100).describe("Identificador (slug) do produto, como retornado por search_catalog."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ slug }, ctx) => {
    const who = caller(ctx);
    if (!who) return NOT_AUTHENTICATED;
    try {
      const detail = await getProductDetail(who.db, slug);
      if (!detail) return failure("Produto não encontrado.");
      const { data: owned } = await who.db.rpc("has_access", { _user_id: who.userId, _product_id: detail.product.id });
      const product = {
        ...toProductJson(detail.product),
        description: detail.product.description,
        includedContent: detail.product.included_content,
        pageCount: detail.product.page_count,
        instructor: detail.instructor ? { name: detail.instructor.name, bio: detail.instructor.bio } : null,
        modules: detail.outline.map((m) => ({
          title: m.title,
          description: m.description,
          lessons: (m.lessons ?? []).map((l) => l.title),
        })),
        bundleItems: detail.bundleItems.map(toProductJson),
        alreadyOwned: owned === true,
      };
      return { content: [{ type: "text", text: JSON.stringify(product) }], structuredContent: { product } };
    } catch {
      return failure("Não foi possível consultar o produto.");
    }
  },
});
