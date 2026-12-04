import { expect, test } from "@playwright/test";
import { db, login } from "./helpers";
import { CLIENT } from "./env";

test("client portal: floating bar, phone tabs, change request", async ({ page }) => {
  await login(page, CLIENT.username, CLIENT.password, /\/business\/portal/);
  await expect(page.locator("header").getByText("Business")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const tabs = page.getByRole("navigation", { name: "Portal sections" }).filter({ visible: true });
  await tabs.getByRole("link", { name: "Event details" }).click();
  await expect(page).toHaveURL(/\/business\/portal\/event/);
  const before = await db.contactMessage.count({ where: { kind: "CHANGE_REQUEST" } });
  await page.locator('textarea[name="message"]').fill("E2E: please add a student ticket at 499.");
  await page.getByRole("button", { name: "Send change request" }).click();
  await expect.poll(() => db.contactMessage.count({ where: { kind: "CHANGE_REQUEST" } })).toBe(before + 1);
});
