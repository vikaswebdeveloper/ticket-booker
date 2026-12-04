import { expect, test } from "@playwright/test";
import { book, login, setCity } from "./helpers";
import { OWNER } from "./env";

test("dashboard is pushed a new booking (live stream) and shows a toast", async ({ page, browser }) => {
  const stream = page.waitForRequest((r) => r.url().includes("/api/admin/live/stream"));
  await login(page, OWNER.email, OWNER.password, /\/business\/admin/);
  await stream; // the dashboard listens to the server instead of polling

  const guest = await browser.newContext();
  await setCity(guest, "Pune");
  const gp = await guest.newPage();
  await book(gp, "acrylic-painting-for-beginners", { name: "Live Tester", email: `live${Date.now()}@example.com` });
  await guest.close();

  await expect(page.getByText("New booking")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Live Tester · 1 ticket/)).toBeVisible(); // the toast (the bookings list refreshes too)
});
