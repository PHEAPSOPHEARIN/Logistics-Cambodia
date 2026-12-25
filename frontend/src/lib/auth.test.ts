import { describe, expect, it } from "vitest";
import { isFresh, readClaims } from "./jwt";
import { canOpen, homeFor } from "./roles";
import { isSameOrigin } from "./server/same-origin";

const token = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.y`;

describe("claims", () => {
  it("reads role and expiry", () => expect(readClaims(token({ exp: 10, role: "shop" }))?.role).toBe("shop"));
  it.each([undefined, "", "garbage", token({ role: "shop" })])("rejects %s", (value) => {
    expect(readClaims(value)).toBeNull();
  });
  it("treats a nearly expired token as stale", () => {
    const claims = readClaims(token({ exp: 100, role: "shop" }));
    expect(isFresh(claims, 30, 60_000)).toBe(true);
    expect(isFresh(claims, 30, 80_000)).toBe(false);
  });
});

describe("role routing", () => {
  it("sends each role home", () => {
    expect(homeFor("admin")).toBe("/admin/dashboard");
    expect(homeFor("master")).toBe("/admin/dashboard");
    expect(homeFor("shop")).toBe("/shop/dashboard");
    expect(homeFor("driver")).toBeNull();
  });
  it("keeps roles in their own area", () => {
    expect(canOpen("shop", "/shop/orders")).toBe(true);
    expect(canOpen("shop", "/admin/dashboard")).toBe(false);
    expect(canOpen("admin", "/administrator")).toBe(false);
  });
});

describe("isSameOrigin", () => {
  const request = (headers: Record<string, string>) => new Request("http://app.test/api", { headers });
  it("accepts a matching origin", () => {
    expect(isSameOrigin(request({ origin: "https://app.test", host: "app.test" }))).toBe(true);
  });
  it("rejects a foreign or missing origin", () => {
    expect(isSameOrigin(request({ origin: "https://evil.test", host: "app.test" }))).toBe(false);
    expect(isSameOrigin(request({ host: "app.test" }))).toBe(false);
  });
});
