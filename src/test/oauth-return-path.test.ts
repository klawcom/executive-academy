import { describe, expect, it } from "vitest";

import { oauthReturnPath, returnSearch } from "@/lib/oauth-return-path";

describe("return path after sign-in", () => {
  it("keeps a same-site path with its query string", () => {
    expect(oauthReturnPath("/.lovable/oauth/consent?authorization_id=abc")).toBe("/.lovable/oauth/consent?authorization_id=abc");
    expect(returnSearch({ redirect: "/carrinho" })).toEqual({ redirect: "/carrinho" });
  });

  it("rejects addresses that leave the site", () => {
    for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example/", "/a\nb", 42, undefined]) {
      expect(oauthReturnPath(bad)).toBe("/");
    }
    expect(returnSearch({ redirect: "//evil.example" })).toEqual({});
  });
});
