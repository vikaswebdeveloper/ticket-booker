/**
 * OPTIONAL: fills the published demo events with fake bookings spread over the last 30 days
 * so the dashboard charts have something to show.   Run:  npx tsx scripts/demo-sales.ts
 * Do NOT run this on a live database.
 */
import { PrismaClient } from "@prisma/client";
import { randomBytes } from "crypto";
const db = new PrismaClient();
const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = () => { const b = randomBytes(10); let s = ""; for (const x of b) s += A[x % A.length]; return `TKT-${s.slice(0, 5)}-${s.slice(5)}`; };
const names = ["Aarav", "Diya", "Kabir", "Isha", "Vihaan", "Anaya", "Arjun", "Myra", "Reyansh", "Sara", "Ayaan", "Kiara"];

(async () => {
  const events = await db.event.findMany({ where: { status: "PUBLISHED" }, include: { ticketTypes: true } });
  let n = 0;
  for (const ev of events) {
    for (let i = 0; i < 70; i++) {
      const tt = ev.ticketTypes[Math.floor(Math.random() ** 1.6 * ev.ticketTypes.length)];
      const qty = 1 + Math.floor(Math.random() ** 3 * 4);
      if (tt.sold + qty > tt.quantity) continue;
      const daysAgo = Math.floor(Math.random() ** 0.7 * 30);
      const createdAt = new Date(Date.now() - daysAgo * 86400000 - Math.random() * 86400000);
      const name = `${names[i % names.length]} ${String.fromCharCode(65 + (i % 26))}.`;
      await db.booking.create({
        data: {
          id: randomBytes(24).toString("base64url"), status: "CONFIRMED", simulated: true, paidAt: createdAt,
          platformFee: Math.round(tt.price * qty * 3), payoutAmount: tt.price * qty * 100 - Math.round(tt.price * qty * 3),
          eventId: ev.id, ticketTypeId: tt.id, name, email: `guest${n}@example.com`, quantity: qty, total: tt.price * qty, createdAt,
          subtotal: tt.price * qty, items: { create: [{ ticketTypeId: tt.id, quantity: qty, unitPrice: tt.price }] },
          tickets: { create: Array.from({ length: qty }, () => ({ code: code(), eventId: ev.id, ticketTypeId: tt.id, pricePaise: tt.price * 100, createdAt, checkedInAt: Math.random() < 0.35 ? new Date() : null, checkedInBy: null })) },
        },
      });
      await db.ticketType.update({ where: { id: tt.id }, data: { sold: { increment: qty } } });
      tt.sold += qty; n++;
    }
  }
  console.log(`Created ${n} demo bookings.`);
})().finally(() => db.$disconnect());
