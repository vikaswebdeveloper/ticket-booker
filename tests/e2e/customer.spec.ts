import { expect, test } from "@playwright/test";
import { expectNoOverflow, setCity } from "./helpers";

test.describe("customer site", () => {
  test("first visit asks for the city (locked), search by state, pick one", async ({ page, context }) => {
    await setCity(context, null);
    await page.goto("/");
    const picker = page.getByRole("dialog", { name: "Select your city" });
    await expect(picker).toBeVisible();
    await expect(picker.getByRole("button", { name: "Close" })).toHaveCount(0); // compulsory
    await page.keyboard.press("Escape");
    await expect(picker).toBeVisible();
    await picker.getByLabel("Search city or state").fill("mahara");
    await expect(picker.getByText("Maharashtra", { exact: true })).toBeVisible();
    await expect(picker.getByRole("button", { name: /^Bengaluru/ })).toHaveCount(0);
    await picker.getByRole("button", { name: /^Pune/ }).click();
    await expect(picker).toBeHidden();
    await expect(page.getByRole("button", { name: "City: Pune. Change city" })).toBeVisible();
    await expect(page.getByText("Showing events near")).toBeVisible();
  });

  test("navbar types, This weekend and filters (category, state, price)", async ({ page, context }) => {
    await setCity(context, "Mumbai");
    await page.goto("/");
    const nav = page.locator("header nav");
    for (const l of ["This weekend", "Music", "Comedy", "Workshops", "Sports", "Conferences"]) await expect(nav.getByRole("link", { name: l, exact: true })).toBeVisible();
    await nav.getByRole("link", { name: "Comedy", exact: true }).click();
    await expect(page).toHaveURL(/\/events\?category=Comedy/);
    await expect(page.getByText(/events? in Comedy/)).toBeVisible();

    await page.goto("/events");
    await page.locator("aside").getByRole("combobox", { name: "State" }).click();
    await page.getByRole("option", { name: "Karnataka" }).click();
    await expect(page).toHaveURL(/state=Karnataka/);
    await expect(page.getByText(/· Karnataka/)).toBeVisible();
    for (const city of await page.locator("main a.card").allInnerTexts()) expect(city).toMatch(/Bengaluru/);

    await page.locator("aside").getByRole("combobox", { name: "Price" }).click();
    await page.getByRole("option", { name: "Free" }).click();
    await expect(page).toHaveURL(/price=free/);
  });

  test("city pages /events/<city> are real pages and switch the visitor's city", async ({ page, context }) => {
    await setCity(context, "Mumbai");
    await page.goto("/events/pune");
    await expect(page).toHaveTitle(/Events in Pune/);
    await expect(page.getByRole("heading", { name: /Events in\s*Pune/ })).toBeVisible();
    for (const t of await page.locator("main a.card").allInnerTexts()) expect(t).toMatch(/Pune/);
    await expect(page.getByRole("button", { name: "City: Pune. Change city" })).toBeVisible();
    // unknown city: "Page not found" (pages that stream a loading skeleton keep HTTP 200, so check the content)
    await page.goto("/events/atlantis");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  test("event, ticket-lookup and legal pages never ask for a city", async ({ page, context }) => {
    await setCity(context, null);
    for (const p of ["/e/neon-nights-2026", "/manage-booking", "/terms"]) {
      await page.goto(p);
      await expect(page.getByRole("dialog", { name: "Select your city" })).toHaveCount(0);
    }
  });

  for (const width of [320, 390, 768, 1440]) {
    test(`no sideways scrolling at ${width}px`, async ({ page, context }) => {
      await setCity(context, "Mumbai");
      await page.setViewportSize({ width, height: 900 });
      for (const p of ["/", "/events", "/events/mumbai", "/e/neon-nights-2026", "/business", "/business/solutions", "/business/pricing"]) {
        await page.goto(p);
        await expectNoOverflow(page);
      }
    });
  }
});
