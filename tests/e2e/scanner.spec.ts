import { expect, test } from "@playwright/test";
import { book, db, login, setCity } from "./helpers";
import { BASE, STAFF } from "./env";

test.describe("scanner", () => {
  test("staff checks guests in online and offline (syncs later)", async ({ page, context, browser }) => {
    // two fresh tickets for the staff member's event
    const guest = await browser.newContext();
    await setCity(guest, "Bengaluru");
    const id = await book(await guest.newPage(), "neon-nights-2026", { more: ["Early Bird"], email: `scan${Date.now()}@example.com` });
    await guest.close();
    const [t1, t2] = await db.ticket.findMany({ where: { bookingId: id }, orderBy: { createdAt: "asc" } });

    await login(page, STAFF.username, STAFF.password, /\/business\/scan/);
    await expect.poll(() => page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("scan-manifest:")))).toBe(true); // offline list ready

    const verify = async (code: string) => {
      await page.getByPlaceholder("TKT-XXXXX-XXXXX").fill(code);
      await page.getByRole("button", { name: "Verify ticket" }).click();
    };
    await verify(t1.code);
    await expect(page.getByText("Welcome in!")).toBeVisible();
    await page.getByRole("button", { name: "Scan next" }).click();
    await verify(t1.code);
    await expect(page.getByText(/Already/).first()).toBeVisible();
    await page.getByRole("button", { name: "Scan next" }).click();

    await context.setOffline(true);
    await verify(t2.code);
    await expect(page.getByText(/offline/i).first()).toBeVisible();
    await page.getByRole("button", { name: "Scan next" }).click();
    expect((await db.ticket.findUniqueOrThrow({ where: { id: t2.id } })).checkedInAt).toBeNull();
    await context.setOffline(false);
    await expect.poll(async () => (await db.ticket.findUniqueOrThrow({ where: { id: t2.id } })).checkedInBy ?? "", { timeout: 20_000 }).toContain("(offline)");
  });

  test("roles stay in their own area; check-in API refuses other sites", async ({ page, request }) => {
    await page.goto("/business/admin");
    await expect(page).toHaveURL(/\/business\/login/);
    await login(page, STAFF.username, STAFF.password, /\/business\/scan/);
    await page.goto("/business/admin");
    await expect(page).toHaveURL(/\/business\/scan/);
    const res = await page.request.post(`${BASE}/api/checkin`, { headers: { Origin: "https://evil.example", "Content-Type": "application/json" }, data: { code: "TKT-X" } });
    expect(res.status()).toBe(403);
    expect((await request.get("/admin")).url()).toContain("/business/"); // old address redirects
  });
});
