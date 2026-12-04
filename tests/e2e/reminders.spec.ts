import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { db } from "./helpers";
import { CRON_SECRET, TMP } from "./env";

test("reminder cron: refuses without the secret, reminds bookings for events within 24h once", async ({ request }) => {
  expect((await request.get("/api/cron/reminders")).status()).toBe(401);

  // an event tomorrow with a booking made 3 hours ago
  const client = await db.client.findFirstOrThrow();
  const ev = await db.event.create({
    data: {
      slug: `reminder-${Date.now()}`, title: "Reminder Test Night", category: "Music", status: "PUBLISHED", clientId: client.id, venue: "Test Hall", city: "Pune",
      startDate: new Date(Date.now() + 12 * 3600_000), description: "Test", ticketTypes: { create: [{ name: "Entry", price: 0, quantity: 10, sold: 1 }] },
    },
    include: { ticketTypes: true },
  });
  const tt = ev.ticketTypes[0];
  const b = await db.booking.create({
    data: {
      id: `rem${Date.now()}aaaaaaaaaaaaaaaaaaaaa`, eventId: ev.id, name: "Rita Reminder", email: "rita@example.com", phone: "9876500001", quantity: 1, total: 0, status: "CONFIRMED",
      createdAt: new Date(Date.now() - 3 * 3600_000), paidAt: new Date(), items: { create: [{ ticketTypeId: tt.id, quantity: 1, unitPrice: 0 }] },
      tickets: { create: [{ code: `TKT-REM${Date.now() % 100000}-AAAAA`, eventId: ev.id, ticketTypeId: tt.id }] },
    },
  });

  const auth = { headers: { Authorization: `Bearer ${CRON_SECRET}` } };
  const first = await (await request.get("/api/cron/reminders", auth)).json();
  expect(first.sent).toBeGreaterThanOrEqual(1);
  expect((await db.booking.findUniqueOrThrow({ where: { id: b.id } })).reminderSentAt).not.toBeNull();
  const second = await (await request.get("/api/cron/reminders", auth)).json();
  expect(second.due).toBe(0); // never twice

  const dir = path.join(TMP, "emails");
  const mail = existsSync(dir) && readdirSync(dir).find((f) => f.includes("rita@example.com") && readFileSync(path.join(dir, f), "utf8").includes("Event reminder"));
  expect(mail).toBeTruthy();
});
