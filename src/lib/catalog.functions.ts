import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getProductDetail, listProducts, PRODUCT_SUMMARY, toSummary, type ProductSummary } from "./catalog.server";
import { buildDefaultInstitutionalPages, FOOTER_LEGAL_SLUGS } from "./institutional-pages";

export type { ProductDetail, ProductSummary } from "./catalog.server";

const asRecord = (value: unknown): Record<string, string> =>
  value && typeof value === "object" ? (value as Record<string, string>) : {};

function buildPagesContext(byKey: Map<string, Record<string, string>>) {
  const contact = byKey.get("contact") ?? {};
  const legal = byKey.get("legal") ?? {};
  return buildDefaultInstitutionalPages({
    companyName: legal["company_name"] ?? "",
    taxId: legal["tax_id"] ?? "",
    address: legal["address"] ?? "",
    supportEmail: contact["support_email"] ?? "",
    phone: contact["phone"] || contact["whatsapp"] || "",
  });
}

export const getSiteSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { supabasePublic } = await import("@/integrations/supabase/client.server");
  const [{ data: settings }, { data: pages }] = await Promise.all([
    supabasePublic.from("app_settings").select("key,value").in("key", ["brand", "contact", "legal", "home"]),
    supabasePublic.from("pages").select("slug,title").order("title"),
  ]);
  const byKey = new Map((settings ?? []).map((s) => [s.key, asRecord(s.value)]));
  const defaults = buildPagesContext(byKey);
  const dbPages = new Map((pages ?? []).map((p) => [p.slug, p]));
  const mergedPages = FOOTER_LEGAL_SLUGS.map((slug) => ({
    slug,
    title: dbPages.get(slug)?.title || defaults[slug]?.title || slug,
  }));

  return {
    contact: byKey.get("contact") ?? {},
    legal: byKey.get("legal") ?? {},
    home: byKey.get("home") ?? {},
    pages: mergedPages,
  };
});

export const siteSettingsQuery = queryOptions({
  queryKey: ["site-settings"],
  queryFn: () => getSiteSettings(),
  staleTime: 5 * 60_000,
});

export const getHome = createServerFn({ method: "GET" }).handler(async () => {
  const { supabasePublic: db } = await import("@/integrations/supabase/client.server");
  const [banners, featured, newest, categories, faqs, testimonials, best] = await Promise.all([
    db.from("banners").select("id,title,subtitle,image_url,cta_label,cta_url,placement").order("sort_order"),
    listProducts(db, { sort: "destaques", limit: 60 }),
    listProducts(db, { limit: 8 }),
    db.from("categories").select("id,name,slug,description").order("sort_order").order("name"),
    db.from("faqs").select("id,question,answer").order("sort_order"),
    db.from("testimonials").select("id,author_name,author_role,quote,avatar_url").order("sort_order"),
    db.rpc("get_best_sellers", { _limit: 8 }),
  ]);

  let bestSellers: ProductSummary[] = [];
  const bestIds = (best.data ?? []).map((row) => row.product_id);
  if (bestIds.length > 0) {
    const { data } = await db.from("products").select(PRODUCT_SUMMARY).in("id", bestIds);
    const byId = new Map(((data ?? []) as unknown as Parameters<typeof toSummary>[0][]).map((p) => [p.id, toSummary(p)]));
    bestSellers = bestIds.flatMap((id) => {
      const product = byId.get(id);
      return product ? [product] : [];
    });
  }

  const onlyFeatured = featured.filter((p) => p.is_featured);
  return {
    banners: banners.data ?? [],
    featuredCourses: onlyFeatured.filter((p) => p.type === "course").slice(0, 8),
    featuredEbooks: onlyFeatured.filter((p) => p.type === "ebook").slice(0, 8),
    bundles: featured.filter((p) => p.type === "bundle").slice(0, 8),
    newest,
    bestSellers,
    categories: categories.data ?? [],
    faqs: faqs.data ?? [],
    testimonials: testimonials.data ?? [],
  };
});

export const homeQuery = queryOptions({ queryKey: ["home"], queryFn: () => getHome(), staleTime: 60_000 });

const catalogInput = z.object({
  type: z.string().max(20).optional(),
  category: z.string().max(100).optional(),
  q: z.string().max(120).optional(),
  sort: z.string().max(20).optional(),
});

export const getCatalog = createServerFn({ method: "GET" })
  .inputValidator((data) => catalogInput.parse(data))
  .handler(async ({ data }) => {
    const { supabasePublic: db } = await import("@/integrations/supabase/client.server");
    const [products, categories] = await Promise.all([
      listProducts(db, data),
      db.from("categories").select("id,name,slug").order("sort_order").order("name"),
    ]);
    return { products, categories: categories.data ?? [] };
  });

export const catalogQuery = (filters: z.infer<typeof catalogInput>) =>
  queryOptions({ queryKey: ["catalog", filters], queryFn: () => getCatalog({ data: filters }), staleTime: 60_000 });

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ slug: z.string() }).parse(data))
  .handler(async ({ data }) => {
    const { supabasePublic: db } = await import("@/integrations/supabase/client.server");
    return getProductDetail(db, data.slug);
  });

export const productQuery = (slug: string) =>
  queryOptions({ queryKey: ["product", slug], queryFn: () => getProduct({ data: { slug } }), staleTime: 60_000 });

export const getPage = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ slug: z.string() }).parse(data))
  .handler(async ({ data }) => {
    if (!/^[a-z0-9-]{1,80}$/.test(data.slug)) return null;
    const { supabasePublic: db } = await import("@/integrations/supabase/client.server");
    const [{ data: page }, { data: settings }] = await Promise.all([
      db.from("pages").select("slug,title,body,updated_at").eq("slug", data.slug).maybeSingle(),
      db.from("app_settings").select("key,value").in("key", ["contact", "legal"]),
    ]);
    const byKey = new Map((settings ?? []).map((s) => [s.key, asRecord(s.value)]));
    const defaults = buildPagesContext(byKey);
    const fallback = defaults[data.slug];

    if (page && page.body.trim()) return page;
    if (fallback) {
      return {
        slug: fallback.slug,
        title: page?.title || fallback.title,
        body: fallback.body,
        updated_at: page?.updated_at ?? new Date().toISOString(),
      };
    }
    return page;
  });

export const pageQuery = (slug: string) =>
  queryOptions({ queryKey: ["page", slug], queryFn: () => getPage({ data: { slug } }), staleTime: 60_000 });
