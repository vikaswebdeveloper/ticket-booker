import { expect, test } from "@playwright/test";
import { book, db, login, setCity } from "./helpers";
import { OWNER } from "./env";

test.describe("booking", () => {
  test("mixed tickets + coupon + tracked source → tickets, receipt, manage booking, cancellation", async ({ page, context }) => {
    await setCity(context, "Bengaluru");
    const code = `E2E${Date.now() % 100000}`;
    await db.coupon.create({ data: { code, type: "PERCENT", value: 10 } });
    const email = `buyer${Date.now()}@example.com`;

    // ?ref=instagram is remembered for the visit and saved with the booking
    const id = await book(page, "neon-nights-2026", { more: ["VIP"], coupon: code, email, query: "?ref=instagram" });
    const b = await db.booking.findUniqueOrThrow({ where: { id }, include: { tickets: true } });
    expect(b.status).toBe("CONFIRMED");
    expect(b.source).toBe("instagram");
    expect(b.couponCode).toBe(code);
    expect(b.subtotal).toBe(799 + 3499);
    expect(b.total).toBe(b.subtotal - b.discount);
    expect(b.tickets).toHaveLength(2);
    await expect(page.getByRole("heading", { name: /You.re going/ })).toBeVisible();

    // printable receipt
    await page.getByRole("link", { name: "Receipt" }).click();
    await expect(page.getByText("Payment receipt", { exact: true })).toBeVisible();
    await expect(page.getByText(`Coupon ${code}`)).toBeVisible();
    await expect(page.getByRole("button", { name: "Download PDF" })).toBeVisible();

    // manage my booking: ID + email + phone
    await page.goto("/manage-booking");
    await page.locator('input[name="bookingId"]').fill(id);
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="phone"]').fill("+91 98765 43210");
    await page.getByRole("button", { name: "Find my booking" }).click();
    await expect(page).toHaveURL(new RegExp(`/t/${id}`));

    // cancellation request → owner approves → ticket cancelled, 50% refund (whole rupees)
    await page.getByRole("button", { name: /Request a cancellation/ }).click();
    await page.locator('input[name="ticketIds"]').first().check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Yes, send request" }).click();
    await expect(page.getByText(/under review/i).first()).toBeVisible();
    const req = await db.cancelRequest.findFirstOrThrow({ where: { bookingId: id } });
    const ticket = await db.ticket.findFirstOrThrow({ where: { bookingId: id, cancelRequestId: req.id } });
    expect(req.refundAmount).toBe(Math.floor(ticket.pricePaise / 200) * 100);

    await login(page, OWNER.email, OWNER.password, /\/business\/admin/);
    await page.goto("/business/admin/cancellations");
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: /Approve & refund/ }).first().click();
    await expect.poll(async () => (await db.cancelRequest.findUniqueOrThrow({ where: { id: req.id } })).status).toBe("APPROVED");
    expect((await db.ticket.findUniqueOrThrow({ where: { id: ticket.id } })).cancelledAt).not.toBeNull();
  });

  test("free ticket is confirmed at once", async ({ page, context }) => {
    await setCity(context, "Bengaluru");
    const id = await book(page, "devmeet-ai-summit", { email: `free${Date.now()}@example.com` });
    const b = await db.booking.findUniqueOrThrow({ where: { id } });
    expect(b.status).toBe("CONFIRMED");
    expect(b.total).toBe(0);
  });
});
