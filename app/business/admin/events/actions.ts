"use server";
import { logActivity } from "@/lib/activity";
import { normalizeCategory } from "@/lib/categories";
import { revalidatePath } from "next/cache";
import { refreshPublicEvents } from "@/lib/public-cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";
import { fromISTInput, slugify } from "@/lib/utils";
import { clip, isEmail, safeUrl } from "@/lib/validate";
import { notifyWaitlistLater } from "@/lib/waitlist";
import { refundCancelledEvent } from "@/lib/event-cancel";

export type EventFormState = { error?: string };
type TTInput = { id?: string; name: string; description?: string; price: number; quantity: number; salesStart?: string; salesEnd?: string };

/** Parse a JSON list from the form, keep only the allowed string fields, drop empty rows. */
function cleanList(raw: string, keys: string[], required: string, max = 50) {
  let v: unknown;
  try { v = JSON.parse(raw || "[]"); } catch { return "[]"; }
  if (!Array.isArray(v)) return "[]";
  const out = v
    .map((row) => Object.fromEntries(keys.map((k) => {
      const v = String((row as Record<string, unknown>)?.[k] ?? "").trim().slice(0, 2000);
      return [k, k.toLowerCase().includes("url") ? safeUrl(v) : v];
    })))
    .filter((row) => row[required])
    .slice(0, max);
  return JSON.stringify(out);
}
function cleanStrings(raw: string, max = 30) {
  try {
    const v = JSON.parse(raw || "[]");
    return JSON.stringify(Array.isArray(v) ? v.map((x) => String(x).trim().slice(0, 1000)).filter(Boolean).slice(0, max) : []);
  } catch { return "[]"; }
}

async function requireOwner() {
  if (!(await getOwner())) throw new Error("Unauthorized");
}

export async function saveEvent(eventId: string | null, _: EventFormState, form: FormData): Promise<EventFormState> {
  await requireOwner();
  const s = (k: string) => clip(form.get(k), k === "description" || k === "terms" || k === "refundPolicy" ? 10000 : 300);

  const title = s("title");
  const slug = slugify(s("slug") || title);
  const description = s("description");
  const venue = s("venue");
  const city = s("city");
  const startDate = fromISTInput(s("startDate"));
  const endDate = fromISTInput(s("endDate"));
  let status = s("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
  if (eventId && (await db.event.findUnique({ where: { id: eventId }, select: { status: true } }))?.status === "CANCELLED") status = "CANCELLED"; // a cancelled event stays cancelled

  if (!title || !description || !venue || !city || !startDate) return { error: "Please fill in all required fields (*)." };
  if (!slug) return { error: "Please enter a valid URL slug." };
  if (endDate && endDate < startDate) return { error: "End time must be after start time." };

  let ticketTypes: TTInput[];
  try {
    ticketTypes = JSON.parse(clip(form.get("ticketTypes"), 50000) || "[]");
    if (!Array.isArray(ticketTypes) || ticketTypes.length > 30) return { error: "Too many ticket types (max 30)." };
    ticketTypes = ticketTypes.map((t) => ({ ...t, name: String(t.name ?? "").slice(0, 80), description: String(t.description ?? "").slice(0, 300), salesStart: String(t.salesStart ?? "").slice(0, 16), salesEnd: String(t.salesEnd ?? "").slice(0, 16) }));
  } catch {
    return { error: "Invalid ticket data." };
  }
  ticketTypes = ticketTypes.filter((t) => t.name?.trim());
  if (ticketTypes.length === 0) return { error: "Add at least one ticket type." };
  for (const t of ticketTypes) {
    if (!Number.isInteger(t.price) || t.price < 0 || t.price > 10_00_000) return { error: `Invalid price for "${t.name}".` };
    const ss = fromISTInput(String(t.salesStart ?? "")), se = fromISTInput(String(t.salesEnd ?? ""));
    if (ss && se && se <= ss) return { error: `"${t.name}": sales end must be after sales start.` };
    if (!Number.isInteger(t.quantity) || t.quantity < 1 || t.quantity > 1_00_000) return { error: `Quantity for "${t.name}" must be at least 1.` };
  }

  const clash = await db.event.findUnique({ where: { slug } });
  if (clash && clash.id !== eventId) return { error: `The URL "/e/${slug}" is already used by another event.` };

  // Client: existing or new
  let clientId = s("clientId");
  if (clientId === "__new") {
    const name = s("newClientName");
    if (!name) return { error: "Please enter the new client's name." };
    const c = await db.client.create({
      data: { name, company: s("newClientCompany") || null, email: s("newClientEmail") || null, phone: s("newClientPhone") || null },
    });
    clientId = c.id;
  } else if (!clientId || !(await db.client.findUnique({ where: { id: clientId } }))) {
    return { error: "Please select a client." };
  }

  const data = {
    title, slug, description, venue, city, startDate, endDate, status, clientId,
    tagline: s("tagline") || null,
    category: normalizeCategory(s("category")),
    address: s("address") || null,
    bannerUrl: safeUrl(s("bannerUrl")) || null,
    gatesOpen: s("gatesOpen") || null,
    ageLimit: s("ageLimit") || null,
    language: s("language") || null,
    dressCode: s("dressCode") || null,
    contactEmail: isEmail(s("contactEmail")) ? s("contactEmail") : null,
    contactPhone: s("contactPhone") || null,
    terms: s("terms") || null,
    refundPolicy: s("refundPolicy") || null,
    amenities: cleanStrings(clip(form.get("amenities"), 5000)),
    gallery: JSON.stringify((JSON.parse(cleanStrings(clip(form.get("gallery"), 50000))) as string[]).map(safeUrl).filter(Boolean)),
    schedule: cleanList(clip(form.get("schedule"), 100000), ["time", "title", "description"], "title"),
    lineup: cleanList(clip(form.get("lineup"), 100000), ["name", "role", "imageUrl"], "name"),
    faqs: cleanList(clip(form.get("faqs"), 100000), ["q", "a"], "q"),
  };

  let id = eventId;
  try {
    if (!eventId) {
      const ev = await db.event.create({
        data: {
          ...data,
          ticketTypes: {
            create: ticketTypes.map((t, i) => ({ name: t.name.trim(), description: t.description?.trim() || null, price: t.price, quantity: t.quantity, sortOrder: i, salesStart: fromISTInput(String(t.salesStart ?? "")), salesEnd: fromISTInput(String(t.salesEnd ?? "")) })),
          },
        },
      });
      id = ev.id;
      await logActivity({ action: "event.create", summary: `Created event "${ev.title}" (${ev.status === "PUBLISHED" ? "published" : "draft"})`, eventId: ev.id });
    } else {
      await db.$transaction(async (tx) => {
        const existing = await tx.ticketType.findMany({ where: { eventId } });
        const keepIds = new Set(ticketTypes.map((t) => t.id).filter(Boolean));
        for (const old of existing) {
          if (!keepIds.has(old.id)) {
            if (old.sold > 0) throw new Error(`Can't remove "${old.name}" - ${old.sold} ticket(s) already sold.`);
            await tx.ticketType.delete({ where: { id: old.id } });
          }
        }
        for (const [i, t] of ticketTypes.entries()) {
          const payload = { name: t.name.trim(), description: t.description?.trim() || null, price: t.price, quantity: t.quantity, sortOrder: i, salesStart: fromISTInput(String(t.salesStart ?? "")), salesEnd: fromISTInput(String(t.salesEnd ?? "")) };
          const old = existing.find((o) => o.id === t.id);
          if (old) {
            if (t.quantity < old.sold) throw new Error(`"${old.name}" quantity can't be below ${old.sold} (already sold).`);
            await tx.ticketType.update({ where: { id: old.id }, data: payload });
          } else {
            await tx.ticketType.create({ data: { ...payload, eventId } });
          }
        }
        await tx.event.update({ where: { id: eventId }, data });
      });
    }
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save the event." };
  }

  // capacity may have gone up, or the event was just published → let waitlisted people know
  if (id) notifyWaitlistLater((await db.ticketType.findMany({ where: { eventId: id }, select: { id: true } })).map((t) => t.id));
  refreshPublicEvents();
  revalidatePath("/", "layout");
  redirect(`/business/admin/events/${id}?saved=1`);
}

export async function setEventStatus(eventId: string, status: "DRAFT" | "PUBLISHED") {
  await requireOwner();
  const r = await db.event.updateMany({ where: { id: eventId, status: { not: "CANCELLED" } }, data: { status } });
  const ev = await db.event.findUnique({ where: { id: eventId }, select: { title: true } });
  if (r.count && ev) await logActivity({ action: status === "PUBLISHED" ? "event.publish" : "event.unpublish", summary: `${status === "PUBLISHED" ? "Published" : "Unpublished"} "${ev.title}"`, eventId });
  refreshPublicEvents();
  revalidatePath("/", "layout");
}

export async function deleteEvent(eventId: string) {
  await requireOwner();
  const gone = await db.event.delete({ where: { id: eventId } });
  await logActivity({ action: "event.delete", summary: `Deleted event "${gone.title}" with all its bookings and tickets` });
  refreshPublicEvents();
  revalidatePath("/", "layout");
  redirect("/business/admin/events");
}

export async function toggleCheckIn(ticketId: string) {
  await requireOwner();
  const t = await db.ticket.findUnique({ where: { id: ticketId } });
  if (!t || t.cancelledAt) return;
  await db.ticket.update({ where: { id: ticketId }, data: t.checkedInAt ? { checkedInAt: null, checkedInBy: null } : { checkedInAt: new Date(), checkedInBy: "Owner (manual)" } });
  revalidatePath("/business/admin/attendees");
}

export type CancelEventState = { error?: string; result?: { refunded: number; failed: number; emailed: number } };

/** Cancel the whole event: stop sales, refund every buyer in full, email them. Re-run retries failures. */
export async function cancelEvent(eventId: string, _: CancelEventState, form: FormData): Promise<CancelEventState> {
  await requireOwner();
  const e = await db.event.findUnique({ where: { id: eventId } });
  if (!e) return { error: "Event not found." };
  if (clip(form.get("confirmTitle"), 300).trim().toLowerCase() !== e.title.trim().toLowerCase()) return { error: "Type the event title exactly to confirm." };
  if (e.status !== "CANCELLED") {
    await db.event.update({ where: { id: eventId }, data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: clip(form.get("reason"), 500) || null } });
  }
  const result = await refundCancelledEvent(eventId);
  await logActivity({ action: "event.cancel", summary: `Cancelled "${e.title}": ${result.refunded} booking${result.refunded === 1 ? "" : "s"} refunded${result.failed ? `, ${result.failed} failed` : ""}, ${result.emailed} emailed`, eventId });
  refreshPublicEvents();
  revalidatePath("/", "layout");
  return { result };
}
