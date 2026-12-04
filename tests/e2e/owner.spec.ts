import { readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { book, db, login, setCity } from "./helpers";
import { OWNER, TMP } from "./env";

test.describe("owner dashboard", () => {
  test.beforeEach(async ({ page }) => { await login(page, OWNER.email, OWNER.password, /\/business\/admin/); });

  test("profile menu opens on hover with the owner settings", async ({ page }) => {
    await page.getByRole("button", { name: "Account menu" }).hover();
    const menu = page.getByRole("menu");
    for (const item of ["Clients", "Scanner staff", "View website", "Log out"]) await expect(menu.getByText(item, { exact: true })).toBeVisible();
    await expect(menu.getByText(OWNER.email)).toBeVisible();
  });

  test("reports: picking an event updates the totals at once", async ({ page, browser }) => {
    const guest = await browser.newContext(); // make sure there is at least one sale
    await setCity(guest, "Pune");
    await book(await guest.newPage(), "unplugged-under-the-stars", { email: `rep${Date.now()}@example.com` });
    await guest.close();
    await page.goto("/business/admin/reports?from=&to=");
    const paid = page.locator(".card", { hasText: "Customers paid" }).first();
    const before = await paid.innerText();
    await page.getByRole("combobox", { name: "Event" }).click();
    await page.getByRole("option", { name: /Open Mic Night/ }).click();
    await expect(page).toHaveURL(/event=/);
    await expect(paid).not.toHaveText(before);
  });

  test("sales by source + message attendees", async ({ page, browser }) => {
    // a customer arrives from a WhatsApp link and books
    const guest = await browser.newContext();
    await setCity(guest, "Mumbai");
    const gp = await guest.newPage();
    await book(gp, "laugh-out-loud-standup-saturday", { email: `wa${Date.now()}@example.com`, query: "?ref=whatsapp" });
    await guest.close();

    const ev = await db.event.findUniqueOrThrow({ where: { slug: "laugh-out-loud-standup-saturday" } });
    await page.goto(`/business/admin/events/${ev.id}`);
    await expect(page.getByRole("row", { name: /WhatsApp/ })).toBeVisible(); // Sales by source table
    await expect(page.getByRole("button", { name: "Instagram" })).toBeVisible(); // tracked share links

    const panel = page.locator("section", { hasText: "Message attendees" });
    await panel.getByLabel("Subject").fill("Doors open 30 minutes later");
    await panel.getByLabel("Message").fill("Hi! Doors now open at 8:30 PM. See you there.");
    page.once("dialog", (d) => d.accept());
    await panel.getByRole("button", { name: /^Send to \d+/ }).click();
    await expect(panel.getByText(/Sending to \d+/)).toBeVisible();
    await expect.poll(async () => (await db.broadcast.findFirst({ where: { eventId: ev.id } }))?.sent ?? 0, { timeout: 30_000 }).toBeGreaterThan(0);
    const dir = path.join(TMP, "emails");
    expect(existsSync(dir) && readdirSync(dir).length).toBeTruthy();
  });
});
