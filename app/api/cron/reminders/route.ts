import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendReminderEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Only callers that send `Authorization: Bearer <CRON_SECRET>` (Vercel Cron does this automatically). */
function authorized(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 16) return false; // disabled until a real secret is set
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return given.length === want.length && timingSafeEqual(given, want);
}

/**
 * Sends the "see you soon" reminder (with QR tickets) to every confirmed booking of an event starting in
 * the next 24 hours. Call every 15 minutes from any scheduler; each booking is reminded at most once, and
 * bookings made in the last hour are skipped (they just got their tickets).
 */
async function run(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const now = Date.now();
  const due = await db.booking.findMany({
    where: {
      status: "CONFIRMED", reminderSentAt: null, createdAt: { lt: new Date(now - 3600_000) },
      event: { status: "PUBLISHED", startDate: { gt: new Date(now), lte: new Date(now + 24 * 3600_000) } },
      tickets: { some: { cancelledAt: null } },
    },
    select: { id: true },
    take: 100, // the rest go out on the next run
  });
  let sent = 0;
  for (const b of due) if (await sendReminderEmail(b.id)) sent++;
  return NextResponse.json({ due: due.length, sent, failed: due.length - sent }, { headers: { "Cache-Control": "no-store" } });
}

export const GET = run;
export const POST = run;
