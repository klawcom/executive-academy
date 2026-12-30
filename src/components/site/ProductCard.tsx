import { Link } from "@tanstack/react-router";

import { Seal } from "@/components/brand/Seal";
import type { ProductSummary } from "@/lib/catalog.functions";
import { discountPercent, effectivePrice, formatMoney, PRODUCT_TYPE_LABEL } from "@/lib/format";

/** Cover with the official seal as a quiet corner mark; a product without a cover shows the seal itself. */
export function ProductCover({ product, priority = false }: { product: Pick<ProductSummary, "cover_url" | "title" | "type">; priority?: boolean }) {
  return (
    <div className="relative aspect-square w-full overflow-hidden bg-muted">
      {product.cover_url ? (
        <img
          src={product.cover_url}
          alt={`Capa de ${product.title}`}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className="size-full object-contain"
        />
      ) : (
        <div className="flex size-full items-center justify-center bg-linear-to-br from-secondary to-transparent">
          <Seal decorative className="size-24 opacity-90" />
        </div>
      )}
      {product.cover_url && product.type !== "ebook" ? (
        <Seal decorative className="absolute bottom-2 right-2 size-10 drop-shadow-md" />
      ) : null}
    </div>
  );
}

export function PriceTag({ price, promoPrice, currency, size = "md" }: { price: number; promoPrice: number | null; currency: string; size?: "md" | "lg" }) {
  const discount = discountPercent(price, promoPrice);
  const current = effectivePrice(price, promoPrice);
  const pixPrice = Math.round(current * 80) / 100;
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className={size === "lg" ? "font-display text-2xl font-extrabold" : "font-display text-lg font-bold"}>
          {formatMoney(current, currency)}
        </span>
        {discount !== null ? (
          <>
            <span className="text-sm text-muted-foreground line-through">{formatMoney(price, currency)}</span>
            <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-brand-foreground">-{discount}%</span>
          </>
        ) : null}
      </div>
      {current > 0 ? (
        <p className="text-xs font-medium text-success">
          {formatMoney(pixPrice, currency)} no Pix (-20%)
        </p>
      ) : null}
    </div>
  );
}

export function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <Link
      to="/produto/$slug"
      params={{ slug: product.slug }}
      className="surface group flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/60 hover:shadow-[0_14px_34px_-14px_rgba(226,180,62,0.35)]"
    >
      <ProductCover product={product} />
      <div className="flex flex-1 flex-col items-center gap-1.5 p-3 text-center sm:gap-2 sm:p-5">
        <p className="eyebrow">
          {PRODUCT_TYPE_LABEL[product.type] ?? product.type}
          {product.category ? ` · ${product.category.name}` : ""}
        </p>
        <h3 className="line-clamp-2 text-sm font-bold leading-snug group-hover:underline sm:text-base">
          {product.title}
        </h3>
        {product.short_description ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {product.short_description}
          </p>
        ) : null}
        <div className="flex flex-col items-center pt-1.5">
          <PriceTag price={product.price} promoPrice={product.promo_price} currency={product.currency} />
        </div>
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { products: ProductSummary[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
