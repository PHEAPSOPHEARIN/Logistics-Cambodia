import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

// Dev credentials live in the backend's .env.
const env = Object.fromEntries(
  readFileSync("../backend/.env", "utf8")
    .split(/\r?\n/)
    .filter((line) => line.includes("="))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
);

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Phone or email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("admin: routing, httpOnly cookies, silent refresh, sign out", async ({ page, context }) => {
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, env.SEED_ADMIN_EMAIL, env.SEED_ADMIN_PASSWORD);
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByText("Local Admin")).toBeVisible();

  const cookies = (await context.cookies()).filter((c) => c.name !== "locale");
  expect(cookies.map((c) => [c.name, c.httpOnly]).sort()).toEqual([
    ["logistics_access", true],
    ["logistics_refresh", true],
  ]);

  await page.goto("/shop/dashboard");
  await expect(page).toHaveURL(/\/admin\/dashboard$/);

  // An expired access cookie disappears; the refresh cookie must renew it.
  await context.clearCookies({ name: "logistics_access" });
  await page.reload();
  await expect(page.getByText("Local Admin")).toBeVisible();

  // Same through the API proxy, which must never hand out tokens.
  await context.clearCookies({ name: "logistics_access" });
  expect((await page.request.get("/api/proxy/auth/me")).status()).toBe(200);
  expect((await page.request.post("/api/proxy/auth/refresh")).status()).toBe(404);

  const stolen = await context.cookies();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);

  // Replaying the old cookies after sign-out gets nowhere.
  await context.addCookies(stolen);
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("shop lands in the shop portal and cannot open admin", async ({ page }) => {
  await signIn(page, env.SEED_SHOP_EMAIL, env.SEED_ADMIN_PASSWORD);
  await expect(page).toHaveURL(/\/shop\/dashboard$/);
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/shop\/dashboard$/);
});

test("wrong password shows an error and stays put", async ({ page }) => {
  await signIn(page, env.SEED_ADMIN_EMAIL, "not-the-password");
  await expect(page.getByRole("alert").filter({ hasText: "Wrong phone/email or password" })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
