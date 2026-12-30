import { auth, defineMcp } from "@lovable.dev/mcp-js";

import getProductTool from "./tools/get-product";
import listMyLibraryTool from "./tools/list-my-library";
import listMyNotificationsTool from "./tools/list-my-notifications";
import listMyOrdersTool from "./tools/list-my-orders";
import listMySupportTicketsTool from "./tools/list-my-support-tickets";
import searchCatalogTool from "./tools/search-catalog";

// Vite inlines the stable ref; the published SUPABASE_URL may be a proxy, which issuer matching rejects.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "executive-academy",
  title: "Executive Academy",
  version: "0.1.0",
  instructions:
    "Ferramentas da EXECUTIVE ACADEMY (cursos, e-books e combos de capacitação executiva). Consulte o catálogo e os detalhes dos produtos, e veja os conteúdos liberados, as compras, os atendimentos e as notificações da pessoa conectada. Tudo é somente leitura; compras são feitas no portal.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    searchCatalogTool,
    getProductTool,
    listMyLibraryTool,
    listMyOrdersTool,
    listMySupportTicketsTool,
    listMyNotificationsTool,
  ],
});
