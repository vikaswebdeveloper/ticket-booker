import { expect, type BrowserContext, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { BASE, DB_URL } from "./env";

/** Direct access to the TEST database for setup and checks. */
export const db = new PrismaClient({ datasources: { db: { url: DB_URL } } });

/** Remember a city so the compulsory city picker doesn't open (pass null to test the picker itself). */
export async function setCity(context: BrowserContext, city: string | null = "Mumbai") {
  await context.clearCookies({ name: "tx_city" });
  if (city) await context.addCookies([{ name: "tx_city", value: encodeURIComponent(city), url: BASE }]);
}

/** Sign in through the real login page. */
export async function login(page: Page, id: string, password: string, expectPath: RegExp) {
  await page.goto("/business/login");
  await page.getByLabel("Email or user ID").fill(id);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(expectPath);
}

/** Book on an event page: `more` = ticket type names to add with +, then fill details and pay (simulated). */
export async function book(page: Page, slug: string, opts: { more?: string[]; coupon?: string; name?: string; email: string; phone?: string; query?: string }) {
  await page.goto(`/e/${slug}${opts.query ?? ""}`);
  for (const t of opts.more ?? []) await page.getByRole("button", { name: `More ${t}` }).click();
  if (opts.coupon) {
    await page.getByPlaceholder("Coupon code").fill(opts.coupon);
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page.getByRole("button", { name: "Remove coupon" })).toBeVisible();
  }
  await page.getByPlaceholder("Full name *").fill(opts.name ?? "E2E Guest");
  await page.getByPlaceholder("Email *").fill(opts.email);
  await page.getByPlaceholder("Phone *").fill(opts.phone ?? "9876543210");
  await page.locator('input[name="agree"]').check();
  await page.getByRole("button", { name: /Pay ₹|Get my free ticket/ }).click();
  await expect(page).toHaveURL(/\/t\/[\w-]{20,}/);
  return page.url().split("/t/")[1].split(/[?#]/)[0];
}

/** No sideways scrolling at the current viewport. */
export async function expectNoOverflow(page: Page) {
  const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(scroll, `page is ${scroll - client}px too wide`).toBeLessThanOrEqual(client + 1);
}
