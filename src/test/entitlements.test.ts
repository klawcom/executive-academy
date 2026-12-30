import { describe, expect, it } from "vitest";

import { resolveEntitlementTargets, selectEntitlementsToRevoke } from "../lib/entitlements.server";

describe("resolveEntitlementTargets", () => {
  it("creates one purchase entitlement for a single course or e-book", () => {
    const targets = resolveEntitlementTargets({
      userId: "u1",
      orderId: "o1",
      orderItemId: "oi1",
      productId: "p1",
      typeSnapshot: "course",
      bundleProductIds: [],
    });
    expect(targets).toEqual([
      { userId: "u1", productId: "p1", orderId: "o1", orderItemId: "oi1", source: "purchase" },
    ]);
  });

  it("expands a bundle into deduplicated bundle entitlements", () => {
    const targets = resolveEntitlementTargets({
      userId: "u1",
      orderId: "o1",
      orderItemId: "oi2",
      productId: "bundle1",
      typeSnapshot: "bundle",
      bundleProductIds: ["c1", "e1", "c1"],
    });
    expect(targets).toHaveLength(2);
    expect(targets.map((t) => t.productId)).toEqual(["c1", "e1"]);
    expect(targets.every((t) => t.source === "bundle" && t.orderItemId === "oi2")).toBe(true);
  });
});

describe("selectEntitlementsToRevoke", () => {
  const activeEntitlements = [
    { id: "ent1", order_id: "o1", order_item_id: "oi1", access_status: "active" },
    { id: "ent2", order_id: "o1", order_item_id: "oi2", access_status: "active" },
    { id: "ent3", order_id: "o2", order_item_id: "oi3", access_status: "active" },
    { id: "ent4", order_id: null, order_item_id: null, access_status: "active" },
  ];

  it("revokes only the refunded item on partial refund and preserves other orders and manual grants", () => {
    const revoked = selectEntitlementsToRevoke(activeEntitlements, "o1", false, ["oi1"]);
    expect(revoked.map((e) => e.id)).toEqual(["ent1"]);
  });

  it("revokes all active entitlements of the order on full refund while preserving other origins", () => {
    const revoked = selectEntitlementsToRevoke(activeEntitlements, "o1", true, []);
    expect(revoked.map((e) => e.id)).toEqual(["ent1", "ent2"]);
  });
});
