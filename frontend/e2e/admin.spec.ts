import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync("../backend/.env", "utf8")
    .split(/\r?\n/)
    .filter((line) => line.includes("="))
    .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)]),
);

test("every admin page works, and a vehicle type can be added and removed", async ({ page }) => {
  test.setTimeout(180_000);
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("response", (r) => r.url().includes("/api/proxy/") && r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));

  await page.goto("/login");
  await page.getByLabel("Phone or email").fill(env.SEED_ADMIN_EMAIL);
  await page.getByLabel("Password").fill(env.SEED_ADMIN_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/dashboard/, { timeout: 60_000 });

  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByText("(soon)")).toHaveCount(0);

  const pages: [link: string, proof: string][] = [
    ["Applications", "New application"],
    ["Shops", "Credit limit"],
    ["Warehouses", "Phnom Penh Central Hub"],
    ["Routes", "SLA (days)"],
    ["Pricing", "Save zone rates"],
    ["Settings", "Create missing routes"],
    ["Vehicles", "AA-1234-A"],
  ];
  for (const [link, proof] of pages) {
    await nav.getByRole("link", { name: link }).click();
    await expect(page.getByText(proof).first()).toBeVisible({ timeout: 60_000 });
  }

  const name = `Browser test ${Date.now()}`;
  await page.getByRole("button", { name: "New vehicle type" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("alert").first()).toBeVisible();
  await dialog.getByLabel("Name *").fill(name);
  problems.length = 0; // the empty submit above was meant to fail
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toHaveCount(0);

  const row = page.getByRole("row", { name: new RegExp(name) });
  page.once("dialog", (confirm) => confirm.accept());
  await row.getByRole("button", { name: "Delete" }).click();
  await expect(row).toHaveCount(0);
  expect(problems).toEqual([]);
});
