import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { listProducts } from "../../catalog.server";
import { toProductJson } from "../product-json";
import { caller, failure, NOT_AUTHENTICATED } from "../supabase";

export default defineTool({
  name: "search_catalog",
  title: "Pesquisar catálogo",
  description:
    "Lista os cursos, e-books e combos publicados na EXECUTIVE ACADEMY, com preço, com filtros opcionais por texto, tipo e categoria.",
  inputSchema: {
    query: z.string().max(80).optional().describe("Texto a procurar no título, na descrição ou nas palavras-chave."),
    type: z.enum(["course", "ebook", "bundle"]).optional().describe("Tipo de produto: curso, e-book ou combo."),
    category: z.string().max(100).optional().describe("Identificador (slug) da categoria."),
    sort: z
      .enum(["recentes", "menor-preco", "maior-preco", "destaques"])
      .optional()
      .describe("Ordenação; o padrão é lançamentos mais recentes."),
    limit: z.number().int().min(1).max(60).optional().describe("Quantidade máxima de produtos (padrão 30)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ query, type, category, sort, limit }, ctx) => {
    const who = caller(ctx);
    if (!who) return NOT_AUTHENTICATED;
    try {
      const products = (await listProducts(who.db, { q: query, type, category, sort, limit: limit ?? 30 })).map(toProductJson);
      return { content: [{ type: "text", text: JSON.stringify(products) }], structuredContent: { products } };
    } catch {
      return failure("Não foi possível consultar o catálogo.");
    }
  },
});
