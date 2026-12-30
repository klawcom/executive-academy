import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { createEbookTicket } from "@/lib/ebook-ticket.server";

export const handlers = apiHandlers(
  apiGet({
    name: "getMobileEbookDetail",
    input: z.object({ id: z.string().uuid() }),
    output: z.object({
      productId: z.string(),
      title: z.string(),
      author: z.string().nullable(),
      shortDescription: z.string(),
      allowRead: z.boolean(),
      allowDownload: z.boolean(),
      fileName: z.string().nullable(),
    }),
    handler: async ({ supabase, userId, input }) => {
      const { data: allowed } = await supabase.rpc("has_access", {
        _user_id: userId,
        _product_id: input.id,
      });
      if (!allowed) throw apiError(403, "Você não possui acesso ativo a este e-book.");

      const { data: product } = await supabase
        .from("products")
        .select("id, title, author, short_description, type")
        .eq("id", input.id)
        .eq("type", "ebook")
        .maybeSingle();

      if (!product) throw apiError(404, "E-book não encontrado.");

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: asset } = await supabaseAdmin
        .from("digital_assets")
        .select("file_name, allow_read, allow_download")
        .eq("product_id", input.id)
        .eq("kind", "ebook_pdf")
        .maybeSingle();

      return {
        productId: product.id,
        title: product.title,
        author: product.author,
        shortDescription: product.short_description,
        allowRead: asset?.allow_read ?? true,
        allowDownload: asset?.allow_download ?? false,
        fileName: asset?.file_name ?? null,
      };
    },
  }),
  apiPost({
    name: "createMobileEbookTicket",
    input: z.object({
      id: z.string().uuid(),
      action: z.enum(["read", "download"]),
    }),
    output: z.object({
      ticket: z.string(),
    }),
    handler: async ({ supabase, userId, input }) => {
      const { data: allowed } = await supabase.rpc("has_access", {
        _user_id: userId,
        _product_id: input.id,
      });
      if (!allowed) throw apiError(403, "Você não possui acesso ativo a este e-book.");

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: asset } = await supabaseAdmin
        .from("digital_assets")
        .select("allow_read, allow_download")
        .eq("product_id", input.id)
        .eq("kind", "ebook_pdf")
        .maybeSingle();

      if (input.action === "read" && asset && !asset.allow_read) {
        throw apiError(403, "Leitura online não habilitada.");
      }
      if (input.action === "download" && (!asset || !asset.allow_download)) {
        throw apiError(403, "Download não habilitado.");
      }

      const ticket = await createEbookTicket({
        userId,
        productId: input.id,
        action: input.action,
      });
      return { ticket };
    },
  }),
);

export const Route = createFileRoute("/api/public/mobile-ebook/$id")({
  staticData: { sitemap: false },
  server: { handlers },
});
