import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

export const PRODUCT_SUMMARY =
  "id,title,slug,short_description,type,cover_url,price,promo_price,currency,author,is_featured,published_at,created_at,category:categories(name,slug)";

export interface ProductSummary {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  type: string;
  cover_url: string | null;
  price: number;
  promo_price: number | null;
  currency: string;
  author: string | null;
  is_featured: boolean;
  category: { name: string; slug: string } | null;
}

interface SummaryRow extends Omit<ProductSummary, "category"> {
  category: { name: string; slug: string } | { name: string; slug: string }[] | null;
}

export function toSummary(row: SummaryRow): ProductSummary {
  const category = Array.isArray(row.category) ? (row.category[0] ?? null) : row.category;
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    short_description: row.short_description,
    type: row.type,
    cover_url: row.cover_url,
    price: Number(row.price),
    promo_price: row.promo_price === null ? null : Number(row.promo_price),
    currency: row.currency,
    author: row.author,
    is_featured: row.is_featured,
    category,
  };
}

export interface CatalogFilters {
  type?: string | undefined;
  category?: string | undefined;
  q?: string | undefined;
  sort?: string | undefined;
  limit?: number | undefined;
}

/** Lists products the caller may see (row-level security keeps drafts and archived ones out). */
export async function listProducts(db: SupabaseClient<Database>, filters: CatalogFilters): Promise<ProductSummary[]> {
  let query = db.from("products").select(PRODUCT_SUMMARY).in("status", ["published", "scheduled"]);
  if (filters.type && ["course", "ebook", "bundle"].includes(filters.type)) query = query.eq("type", filters.type);
  if (filters.category) {
    const { data: category } = await db.from("categories").select("id").eq("slug", filters.category).maybeSingle();
    if (!category) return [];
    query = query.eq("category_id", category.id);
  }
  const term = (filters.q ?? "").replace(/[%,()*\\"']/g, " ").trim().slice(0, 80);
  if (term) {
    query = query.or(`title.ilike.%${term}%,short_description.ilike.%${term}%,keywords.cs.{${term.toLowerCase()}}`);
  }
  if (filters.sort === "menor-preco") query = query.order("effective_price", { ascending: true });
  else if (filters.sort === "maior-preco") query = query.order("effective_price", { ascending: false });
  else if (filters.sort === "destaques") query = query.order("is_featured", { ascending: false });
  query = query.order("published_at", { ascending: false, nullsFirst: false }).order("id");
  const { data, error } = await query.limit(filters.limit ?? 60);
  if (error) throw error;
  return (data as unknown as SummaryRow[]).map(toSummary);
}

export interface ProductDetail {
  product: ProductSummary & {
    description: string;
    included_content: string;
    page_count: number | null;
    seo_title: string | null;
    seo_description: string | null;
  };
  media: { id: string; url: string; alt: string }[];
  instructor: { name: string | null; bio: string | null } | null;
  outline: { id: string; title: string; description: string | null; lessons: { id: string; title: string }[] }[];
  bundleItems: ProductSummary[];
  related: ProductSummary[];
}

export async function getProductDetail(db: SupabaseClient<Database>, slug: string): Promise<ProductDetail | null> {
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
  const { data: row, error } = await db
    .from("products")
    .select(`${PRODUCT_SUMMARY},description,included_content,page_count,seo_title,seo_description,category_id`)
    .eq("slug", slug)
    .in("status", ["published", "scheduled"])
    .maybeSingle();
  if (error) throw error;
  if (!row) return null;
  const raw = row as unknown as SummaryRow & {
    description: string;
    included_content: string;
    page_count: number | null;
    seo_title: string | null;
    seo_description: string | null;
    category_id: string | null;
  };

  const [media, course, outline, bundle, related] = await Promise.all([
    db.from("product_media").select("id,url,alt").eq("product_id", raw.id).order("sort_order"),
    raw.type === "course"
      ? db.from("courses").select("instructor_name,instructor_bio").eq("product_id", raw.id).maybeSingle()
      : Promise.resolve({ data: null }),
    raw.type === "course" ? db.rpc("get_course_outline", { _product_id: raw.id }) : Promise.resolve({ data: [] }),
    raw.type === "bundle"
      ? db
          .from("bundles")
          .select(`bundle_items(sort_order,product:products(${PRODUCT_SUMMARY}))`)
          .eq("product_id", raw.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    raw.category_id
      ? db
          .from("products")
          .select(PRODUCT_SUMMARY)
          .eq("category_id", raw.category_id)
          .neq("id", raw.id)
          .in("status", ["published", "scheduled"])
          .order("published_at", { ascending: false, nullsFirst: false })
          .limit(4)
      : Promise.resolve({ data: [] }),
  ]);

  const bundleRows = (bundle.data as unknown as { bundle_items: { sort_order: number; product: SummaryRow | null }[] } | null)
    ?.bundle_items;

  return {
    product: {
      ...toSummary(raw),
      description: raw.description,
      included_content: raw.included_content,
      page_count: raw.page_count,
      seo_title: raw.seo_title,
      seo_description: raw.seo_description,
    },
    media: media.data ?? [],
    instructor: course.data ? { name: course.data.instructor_name, bio: course.data.instructor_bio } : null,
    outline: (outline.data as unknown as ProductDetail["outline"] | null) ?? [],
    bundleItems: (bundleRows ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .flatMap((item) => (item.product ? [toSummary(item.product)] : [])),
    related: ((related.data ?? []) as unknown as SummaryRow[]).map(toSummary),
  };
}
