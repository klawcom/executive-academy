import type { ProductSummary } from "../catalog.server";

const TYPE_LABEL: Record<string, string> = { course: "Curso", ebook: "E-book", bundle: "Combo" };

export const toProductJson = (p: ProductSummary) => ({
  id: p.id,
  title: p.title,
  slug: p.slug,
  type: p.type,
  typeLabel: TYPE_LABEL[p.type] ?? p.type,
  shortDescription: p.short_description,
  price: p.price,
  promoPrice: p.promo_price,
  currency: p.currency,
  author: p.author,
  featured: p.is_featured,
  category: p.category ? { name: p.category.name, slug: p.category.slug } : null,
  path: `/produto/${p.slug}`,
});
