"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { clip } from "@/lib/validate";

export type FindState = { error?: string };
const NOT_FOUND = "We couldn't find a booking with those details. Please check all three and try again.";
const digits = (s: string) => s.replace(/\D/g, "").slice(-10); // compare the last 10 digits (ignores +91, spaces, dashes)

/** All three must match: booking ID + booking email + booking phone. */
export async function findBooking(_: FindState, form: FormData): Promise<FindState> {
  const ip = await clientIp();
  if (!rateLimit(`manage:${ip}`, 10, 15 * 60 * 1000).ok) return { error: "Too many attempts. Please wait 15 minutes and try again." };
  const key = `manage|${ip}`;
  if ((await db.loginAttempt.count({ where: { key, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } })) >= 15)
    return { error: "Too many attempts. Please try again in an hour." };

  const bookingId = clip(form.get("bookingId"), 64).replace(/\s/g, "");
  const email = clip(form.get("email"), 254).toLowerCase();
  const phone = digits(clip(form.get("phone"), 20));
  if (!bookingId || !email || phone.length < 7) return { error: "Please fill in your booking ID, email and phone number." };

  const b = await db.booking.findUnique({ where: { id: bookingId } });
  const ok = b && b.email.toLowerCase() === email && b.phone && digits(b.phone) === phone;
  if (!ok) {
    await db.loginAttempt.create({ data: { key } });
    return { error: NOT_FOUND }; // same message whatever was wrong - doesn't reveal which field
  }
  redirect(`/t/${b!.id}`);
}
