"use server";
import { db } from "@/lib/db";
import { limitByIp } from "@/lib/rate-limit";
import { clip, isEmail, isPhone } from "@/lib/validate";

export type ContactState = { ok?: boolean; error?: string };

export async function sendContact(_: ContactState, form: FormData): Promise<ContactState> {
  if (clip(form.get("website"), 100)) return { ok: true }; // bot filled the hidden field - pretend success
  const rl = await limitByIp("contact", 5, 60 * 60 * 1000);
  if (!rl.ok) return { error: "You've sent several messages already. Please try again later." };

  const name = clip(form.get("name"), 100);
  const email = clip(form.get("email"), 254);
  const phone = clip(form.get("phone"), 20);
  const company = clip(form.get("company"), 120);
  const message = clip(form.get("message"), 5000);

  if (!name || !email || !message) return { error: "Please fill in your name, email and message." };
  if (!isEmail(email)) return { error: "Please enter a valid email address." };
  if (phone && !isPhone(phone)) return { error: "Please enter a valid phone number." };

  await db.contactMessage.create({ data: { name, email, phone: phone || null, company: company || null, message } });
  return { ok: true };
}
