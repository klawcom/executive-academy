export type ProductType = "course" | "ebook" | "bundle";

export const PRODUCT_TYPE_LABEL: Record<string, string> = {
  course: "Curso",
  ebook: "E-book",
  bundle: "Combo",
};

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "Pendente",
  awaiting_payment: "Aguardando pagamento",
  paid: "Pago",
  canceled: "Cancelado",
  refunded: "Reembolsado",
  partially_refunded: "Reembolsado parcialmente",
  failed: "Não aprovado",
};

export const PRODUCT_STATUS_LABEL: Record<string, string> = {
  draft: "Rascunho",
  published: "Publicado",
  scheduled: "Agendado",
  archived: "Arquivado",
};

export function formatMoney(value: number, currency = "BRL"): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: currency.trim() || "BRL" }).format(value);
}

/** Whole-percent discount of a promotional price, or null when there is no real discount. */
export function discountPercent(price: number, promoPrice: number | null): number | null {
  if (promoPrice === null || price <= 0 || promoPrice >= price) return null;
  return Math.round(((price - promoPrice) / price) * 100);
}

export function effectivePrice(price: number, promoPrice: number | null): number {
  return promoPrice !== null && promoPrice < price ? promoPrice : price;
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(iso));
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Extracts the 11-character video id from a YouTube link, or accepts a bare id. */
export function parseYouTubeId(input: string): string | null {
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  const match = /(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/.exec(value);
  return match?.[1] ?? null;
}
