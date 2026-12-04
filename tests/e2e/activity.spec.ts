import { expect, test } from "@playwright/test";
import { db, login } from "./helpers";
import { OWNER } from "./env";

test.describe("activity log and errors", () => {
  test.beforeEach(async ({ page }) => { await login(page, OWNER.email, OWNER.password, /\/business\/admin/); });

  test("owner actions are recorded (who, what, when)", async ({ page }) => {
    const code = `LOG${Date.now() % 100000}`;
    await db.coupon.create({ data: { code, type: "PERCENT", value: 5 } });
    await page.goto("/business/admin/coupons");
    await page.locator("div", { hasText: code }).getByRole("button", { name: "Turn off" }).last().click();
    await expect.poll(async () => (await db.coupon.findUniqueOrThrow({ where: { code } })).active).toBe(false);

    await page.goto("/business/admin/activity?group=coupons");
    await expect(page.getByText(`Turned coupon ${code} off`)).toBeVisible();
    await page.goto("/business/admin/activity?group=logins");
    await expect(page.getByText("Owner signed in").first()).toBeVisible();
  });

  test("errors are listed with a sidebar badge and can be resolved", async ({ page }) => {
    const key = `test:E2E simulated failure ${Date.now()}`;
    await db.errorLog.create({ data: { key, kind: "test", message: key.slice(5), detail: "created by the e2e test" } });
    await page.goto("/business/admin/activity?tab=errors");
    const row = page.locator("li", { hasText: key.slice(5) });
    await expect(row).toBeVisible();
    await expect(page.locator("aside").getByRole("link", { name: /Activity/ })).toContainText(/\d/); // open errors badge
    await row.getByRole("button", { name: "Mark resolved" }).click();
    await expect.poll(async () => (await db.errorLog.findUniqueOrThrow({ where: { key } })).resolved).toBe(true);
  });
});
