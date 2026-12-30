import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

const MobileCatalogItem = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  shortDescription: z.string(),
  type: z.string(),
  coverUrl: z.string().nullable(),
  categoryName: z.string().nullable(),
});

export const handlers = apiHandlers(
  apiGet({
    name: "getMobileCatalog",
    public: true,
    input: z
      .object({
        type: z.enum(["all", "course", "ebook", "bundle"]).optional(),
        q: z.string().max(100).optional(),
      })
      .optional(),
    output: z.object({
      items: z.array(MobileCatalogItem),
    }),
    handler: async ({ supabase, input }) => {
      const nowIso = new Date().toISOString();
      let query = supabase
        .from("products")
        .select("id, title, slug, short_description, type, cover_url, category:categories(name)")
        .or(`status.eq.published,and(status.eq.scheduled,published_at.lte.${nowIso})`)
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(60);

      if (input?.type && input.type !== "all") {
        query = query.eq("type", input.type);
      }
      if (input?.q?.trim()) {
        const term = input.q.trim().replace(/[%_]/g, "");
        query = query.or(`title.ilike.%${term}%,short_description.ilike.%${term}%`);
      }

      const { data, error } = await query;
      if (error) throw error;

      return {
        items: (data ?? []).map((p) => {
          const cat = p.category as unknown as { name?: string } | null;
          return {
            id: p.id,
            title: p.title,
            slug: p.slug,
            shortDescription: p.short_description,
            type: p.type,
            coverUrl: p.cover_url,
            categoryName: cat?.name ?? null,
          };
        }),
      };
    },
  }),
);

export const Route = createFileRoute("/api/public/catalog")({
  staticData: { sitemap: false },
  server: { handlers },
});
