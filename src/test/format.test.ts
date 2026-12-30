import { describe, expect, it } from "vitest";

import { discountPercent, effectivePrice, parseYouTubeId, slugify } from "@/lib/format";

describe("pricing", () => {
  it("computes the discount from normal and promotional price", () => {
    expect(discountPercent(200, 150)).toBe(25);
  });
  it("shows no discount without a lower promotional price", () => {
    expect(discountPercent(200, null)).toBeNull();
    expect(discountPercent(200, 200)).toBeNull();
  });
  it("charges the promotional price only when it is lower", () => {
    expect(effectivePrice(200, 150)).toBe(150);
    expect(effectivePrice(200, null)).toBe(200);
  });
});

describe("youtube ids", () => {
  it("reads the id from the usual link shapes", () => {
    expect(parseYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });
  it("rejects anything that is not a video", () => {
    expect(parseYouTubeId("https://example.com/video")).toBeNull();
  });
});

describe("slugs", () => {
  it("removes accents and symbols", () => {
    expect(slugify("Gestão Estratégica: Nível 1")).toBe("gestao-estrategica-nivel-1");
  });
});
