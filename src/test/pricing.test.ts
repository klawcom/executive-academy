import { describe, expect, it } from "vitest";

import { calculateCartTotals, validateCouponForCart, type CouponInput } from "../lib/pricing";

const baseProducts = [
  { id: "p1", title: "Curso Liderança", type: "course", cover_url: null, price: 200, promo_price: 150 },
  { id: "p2", title: "E-book Estratégia", type: "ebook", cover_url: null, price: 100, promo_price: null },
];

const baseCoupon: CouponInput = {
  id: "c1",
  code: "EXEC20",
  type: "percent",
  value: 20,
  startsAt: null,
  expiresAt: null,
  maxRedemptions: null,
  totalRedemptions: 0,
  maxPerUser: null,
  userRedemptions: 0,
  minOrderAmount: null,
  eligibleProductIds: [],
  isActive: true,
};

describe("calculateCartTotals", () => {
  it("computes subtotal using promotional price without coupon", () => {
    const res = calculateCartTotals(baseProducts, null);
    expect(res.subtotal).toBe(250);
    expect(res.discountTotal).toBe(0);
    expect(res.total).toBe(250);
  });

  it("applies percentage coupon across all items", () => {
    const res = calculateCartTotals(baseProducts, baseCoupon);
    expect(res.subtotal).toBe(250);
    expect(res.discountTotal).toBe(50);
    expect(res.total).toBe(200);
  });

  it("applies fixed coupon only to eligible products", () => {
    const coupon: CouponInput = {
      ...baseCoupon,
      type: "fixed",
      value: 40,
      eligibleProductIds: ["p2"],
    };
    const res = calculateCartTotals(baseProducts, coupon);
    expect(res.discountTotal).toBe(40);
    expect(res.total).toBe(210);
    expect(res.items[0]?.lineTotal).toBe(150);
    expect(res.items[1]?.lineTotal).toBe(60);
  });
  it("applies 20% Pix discount only when Pix is selected", () => {
    const ebook = [{ id: "e1", title: "E-book", type: "ebook", cover_url: null, price: 9.9, promo_price: null }];
    const cardRes = calculateCartTotals(ebook, null, 0);
    expect(cardRes.total).toBe(9.9);
    const pixRes = calculateCartTotals(ebook, null, 20);
    expect(pixRes.discountTotal).toBe(1.98);
    expect(pixRes.total).toBe(7.92);
  });
});

describe("validateCouponForCart", () => {
  it("rejects inactive or expired coupons and minimum order shortfalls", () => {
    const items = calculateCartTotals(baseProducts, null).items;
    expect(validateCouponForCart({ ...baseCoupon, isActive: false }, items)).toMatch(/inativo/i);
    expect(validateCouponForCart({ ...baseCoupon, expiresAt: "2020-01-01T00:00:00Z" }, items)).toMatch(/expirou/i);
    expect(validateCouponForCart({ ...baseCoupon, minOrderAmount: 300 }, items)).toMatch(/mínimo/i);
    expect(validateCouponForCart(baseCoupon, items)).toBeNull();
  });
});
