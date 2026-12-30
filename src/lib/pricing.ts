import { effectivePrice } from "./format";

export interface PricedCartItem {
  productId: string;
  title: string;
  type: string;
  coverUrl: string | null;
  listPrice: number;
  unitPrice: number;
}

export interface CouponInput {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  startsAt: string | null;
  expiresAt: string | null;
  maxRedemptions: number | null;
  totalRedemptions: number;
  maxPerUser: number | null;
  userRedemptions: number;
  minOrderAmount: number | null;
  eligibleProductIds: string[];
  isActive: boolean;
}

export interface CalculatedTotals {
  subtotal: number;
  discountTotal: number;
  total: number;
  items: (PricedCartItem & { discountAmount: number; lineTotal: number })[];
}

export function validateCouponForCart(
  coupon: CouponInput,
  items: PricedCartItem[],
  now = new Date(),
): string | null {
  if (!coupon.isActive) return "Este cupom está inativo.";
  if (coupon.startsAt && new Date(coupon.startsAt) > now) return "Este cupom ainda não está ativo.";
  if (coupon.expiresAt && new Date(coupon.expiresAt) < now) return "Este cupom expirou.";
  if (coupon.maxRedemptions !== null && coupon.totalRedemptions >= coupon.maxRedemptions) {
    return "Este cupom atingiu o limite máximo de utilizações.";
  }
  if (coupon.maxPerUser !== null && coupon.userRedemptions >= coupon.maxPerUser) {
    return "Você já atingiu o limite de uso deste cupom.";
  }

  const subtotal = items.reduce((acc, it) => acc + it.unitPrice, 0);
  if (coupon.minOrderAmount !== null && subtotal < coupon.minOrderAmount) {
    return `Valor mínimo do pedido para este cupom é R$ ${coupon.minOrderAmount.toFixed(2)}.`;
  }

  if (coupon.eligibleProductIds.length > 0) {
    const hasEligible = items.some((it) => coupon.eligibleProductIds.includes(it.productId));
    if (!hasEligible) return "Este cupom não se aplica aos produtos do seu carrinho.";
  }

  return null;
}

export function calculateCartTotals(
  rawItems: {
    id: string;
    title: string;
    type: string;
    cover_url: string | null;
    price: number;
    promo_price: number | null;
  }[],
  coupon: CouponInput | null,
  pixDiscountPercent = 0,
): CalculatedTotals {
  const priced: PricedCartItem[] = rawItems.map((it) => ({
    productId: it.id,
    title: it.title,
    type: it.type,
    coverUrl: it.cover_url,
    listPrice: Number(it.price),
    unitPrice: effectivePrice(Number(it.price), it.promo_price !== null ? Number(it.promo_price) : null),
  }));

  const subtotal = roundMoney(priced.reduce((acc, it) => acc + it.unitPrice, 0));
  if (priced.length === 0) {
    return {
      subtotal: 0,
      discountTotal: 0,
      total: 0,
      items: [],
    };
  }

  let couponItems = priced.map((it) => ({ ...it, discountAmount: 0, lineTotal: it.unitPrice }));
  if (coupon) {
    const eligibleSet = new Set(coupon.eligibleProductIds);
    const isEligible = (productId: string) => eligibleSet.size === 0 || eligibleSet.has(productId);
    const eligibleSubtotal = roundMoney(
      priced.filter((it) => isEligible(it.productId)).reduce((acc, it) => acc + it.unitPrice, 0),
    );

    let discountTotal = 0;
    if (eligibleSubtotal > 0) {
      if (coupon.type === "percent") {
        discountTotal = roundMoney(eligibleSubtotal * (Math.min(100, coupon.value) / 100));
      } else {
        discountTotal = roundMoney(Math.min(eligibleSubtotal, coupon.value));
      }
    }

    let remainingDiscount = discountTotal;
    couponItems = priced.map((it, idx) => {
      if (!isEligible(it.productId) || eligibleSubtotal <= 0 || remainingDiscount <= 0) {
        return { ...it, discountAmount: 0, lineTotal: it.unitPrice };
      }
      const isLastEligible = priced.slice(idx + 1).every((next) => !isEligible(next.productId));
      const itemDiscount = isLastEligible
        ? roundMoney(Math.min(it.unitPrice, remainingDiscount))
        : roundMoney(Math.min(it.unitPrice, (it.unitPrice / eligibleSubtotal) * discountTotal));
      remainingDiscount = roundMoney(remainingDiscount - itemDiscount);
      return {
        ...it,
        discountAmount: itemDiscount,
        lineTotal: roundMoney(Math.max(0, it.unitPrice - itemDiscount)),
      };
    });
  }

  const pct = Math.max(0, Math.min(100, pixDiscountPercent));
  const finalItems =
    pct > 0
      ? couponItems.map((it) => {
          const pixDiscount = roundMoney(it.lineTotal * (pct / 100));
          return {
            ...it,
            discountAmount: roundMoney(it.discountAmount + pixDiscount),
            lineTotal: roundMoney(Math.max(0, it.lineTotal - pixDiscount)),
          };
        })
      : couponItems;

  const finalDiscount = roundMoney(finalItems.reduce((acc, it) => acc + it.discountAmount, 0));
  return {
    subtotal,
    discountTotal: finalDiscount,
    total: roundMoney(Math.max(0, subtotal - finalDiscount)),
    items: finalItems,
  };
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}
