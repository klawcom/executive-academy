import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";

const UnlockedItem = z.object({
  productId: z.string(),
  title: z.string(),
  shortDescription: z.string(),
  type: z.enum(["course", "ebook"]),
  coverUrl: z.string().nullable(),
  author: z.string().nullable(),
  grantedAt: z.string(),
});

export const handlers = apiHandlers(
  apiGet({
    name: "getMobileMyContents",
    output: z.object({
      fullName: z.string(),
      email: z.string(),
      courses: z.array(UnlockedItem),
      ebooks: z.array(UnlockedItem),
    }),
    handler: async ({ supabase, userId, getUser }) => {
      const user = await getUser();
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, email, is_blocked")
        .eq("id", userId)
        .maybeSingle();

      if (profile?.is_blocked) {
        throw apiError(403, "Sua conta está bloqueada.");
      }

      const { data: ents, error } = await supabase
        .from("entitlements")
        .select("product_id, granted_at, product:products(id, title, short_description, type, cover_url, author)")
        .eq("user_id", userId)
        .eq("access_status", "active")
        .order("granted_at", { ascending: false });

      if (error) throw error;

      const courses: z.infer<typeof UnlockedItem>[] = [];
      const ebooks: z.infer<typeof UnlockedItem>[] = [];
      const seen = new Set<string>();

      for (const row of ents ?? []) {
        const p = row.product as unknown as {
          id: string;
          title: string;
          short_description: string;
          type: string;
          cover_url: string | null;
          author: string | null;
        } | null;
        if (!p || seen.has(p.id)) continue;
        seen.add(p.id);
        if (p.type === "course") {
          courses.push({
            productId: p.id,
            title: p.title,
            shortDescription: p.short_description,
            type: "course",
            coverUrl: p.cover_url,
            author: p.author,
            grantedAt: row.granted_at,
          });
        } else if (p.type === "ebook") {
          ebooks.push({
            productId: p.id,
            title: p.title,
            shortDescription: p.short_description,
            type: "ebook",
            coverUrl: p.cover_url,
            author: p.author,
            grantedAt: row.granted_at,
          });
        }
      }

      return {
        fullName: profile?.full_name ?? "",
        email: profile?.email || user.email,
        courses,
        ebooks,
      };
    },
  }),
);

export const Route = createFileRoute("/api/public/mobile-contents")({
  staticData: { sitemap: false },
  server: { handlers },
});
