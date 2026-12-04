"use client";
import { EVENT_CATEGORIES, normalizeCategory } from "@/lib/categories";
import { Select } from "@/components/ui/select";
import { submitWith } from "@/lib/submit";
import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, ImageIcon, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { AMENITIES } from "@/lib/event-extras";
import { AmenityIcon } from "@/components/site/amenity-icon";
import { ImageUpload } from "@/components/admin/image-upload";
import { cn } from "@/lib/utils";
import { saveEvent, type EventFormState } from "./actions";

type TT = { id?: string; key: string; name: string; description: string; price: string; quantity: string; sold?: number; salesStart: string; salesEnd: string };
export type EventInitial = {
  id?: string;
  title?: string; slug?: string; tagline?: string; description?: string; category?: string;
  startDate?: string; endDate?: string; venue?: string; address?: string; city?: string;
  bannerUrl?: string; status?: string; clientId?: string;
  gatesOpen?: string; ageLimit?: string; language?: string; dressCode?: string; contactEmail?: string; contactPhone?: string;
  terms?: string; refundPolicy?: string;
  amenities?: string[]; gallery?: string[];
  schedule?: Row[]; lineup?: Row[]; faqs?: Row[];
  ticketTypes?: { id: string; name: string; description: string | null; price: number; quantity: number; sold: number; salesStart: string; salesEnd: string }[];
};

type Row = Record<string, string>;
type Field = { key: string; placeholder: string; span?: string; textarea?: boolean; image?: boolean };

/** Small repeatable-rows editor used for schedule, line-up, FAQs and gallery. */
function ListEditor({ rows, setRows, fields, addLabel, blank }: { rows: Row[]; setRows: (r: Row[]) => void; fields: Field[]; addLabel: string; blank: Row }) {
  const set = (i: number, k: string, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    setRows(next);
  };
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={i} className="animate-fade-up flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
          {fields.filter((f) => f.image).map((f) => <ImageUpload key={f.key} compact value={r[f.key] ?? ""} onChange={(v) => set(i, f.key, v)} />)}
          <div className="grid flex-1 gap-2 sm:grid-cols-6">
            {fields.filter((f) => !f.image).map((f) =>
              f.textarea ? (
                <textarea key={f.key} rows={2} className={cn("input", f.span ?? "sm:col-span-6")} placeholder={f.placeholder} value={r[f.key] ?? ""} onChange={(e) => set(i, f.key, e.target.value)} />
              ) : (
                <input key={f.key} className={cn("input", f.span ?? "sm:col-span-6")} placeholder={f.placeholder} value={r[f.key] ?? ""} onChange={(e) => set(i, f.key, e.target.value)} />
              ),
            )}
          </div>
          <div className="flex flex-col gap-1">
            <button type="button" className="btn btn-ghost p-1.5" onClick={() => move(i, -1)} disabled={i === 0} title="Move up"><ArrowUp className="size-3.5" /></button>
            <button type="button" className="btn btn-ghost p-1.5" onClick={() => move(i, 1)} disabled={i === rows.length - 1} title="Move down"><ArrowDown className="size-3.5" /></button>
            <button type="button" className="btn btn-ghost p-1.5 hover:text-red-300" onClick={() => setRows(rows.filter((_, j) => j !== i))} title="Remove"><Trash2 className="size-3.5" /></button>
          </div>
        </div>
      ))}
      <button type="button" className="btn btn-secondary" onClick={() => setRows([...rows, { ...blank }])}><Plus className="size-4" /> {addLabel}</button>
    </div>
  );
}

/** Gallery: grid of uploaded photos + multi-file upload */
function GalleryEditor({ rows, setRows }: { rows: Row[]; setRows: (r: Row[]) => void }) {
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState("");
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setError("");
    const list = [...files].slice(0, 20);
    setBusy(list.length);
    const urls: string[] = [];
    for (const f of list) {
      const fd = new FormData(); fd.set("file", f);
      const res = await fetch("/api/upload", { method: "POST", body: fd }).catch(() => null);
      const data = await res?.json().catch(() => ({}));
      if (res?.ok && data?.url) urls.push(data.url); else setError(data?.error || "Some images could not be uploaded.");
      setBusy((b) => b - 1);
    }
    setRows([...rows, ...urls.map((url) => ({ url }))]);
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {rows.map((r, i) => (
          <div key={r.url + i} className="group relative aspect-square overflow-hidden rounded-xl border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={r.url} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-black/60 text-snow opacity-0 transition group-hover:opacity-100" aria-label="Remove photo"><Trash2 className="size-3.5" /></button>
          </div>
        ))}
        <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed border-white/15 text-center text-xs text-slate-400 transition hover:border-white/30 hover:text-white">
          <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="hidden" onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          {busy > 0 ? <span className="flex flex-col items-center gap-1"><Loader2 className="size-5 animate-spin text-fuchsia-300" />{busy} left…</span> : <span className="flex flex-col items-center gap-1"><Plus className="size-5" />Add photos</span>}
        </label>
      </div>
      {error && <p className="text-xs text-red-300">{error}</p>}
    </div>
  );
}

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
let k = 0;
const newTT = (p: Partial<TT> = {}): TT => ({ key: `n${k++}`, name: "", description: "", price: "0", quantity: "100", salesStart: "", salesEnd: "", ...p });

function Section({ step, title, desc, children }: { step: number; title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="card animate-fade-up grid gap-6 p-4 sm:p-6 lg:grid-cols-[240px_1fr] lg:p-8 [&>*]:min-w-0">
      <div>
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 text-sm font-bold text-snow">{step}</span>
        <h2 className="mt-3 font-display text-lg font-semibold text-white">{title}</h2>
        <p className="mt-1 text-sm text-slate-400">{desc}</p>
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function EventForm({ initial = {}, clients }: { initial?: EventInitial; clients: { id: string; name: string; company: string | null }[] }) {
  const [state, action, pending] = useActionState<EventFormState, FormData>(saveEvent.bind(null, initial.id ?? null), {});
  const [title, setTitle] = useState(initial.title ?? "");
  const [slug, setSlug] = useState(initial.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(!!initial.slug);
  const [clientId, setClientId] = useState(initial.clientId ?? (clients[0]?.id || "__new"));
  const [banner, setBanner] = useState(initial.bannerUrl ?? "");
  const [tickets, setTickets] = useState<TT[]>(
    initial.ticketTypes?.length
      ? initial.ticketTypes.map((t) => ({ id: t.id, key: t.id, name: t.name, description: t.description ?? "", price: String(t.price), quantity: String(t.quantity), sold: t.sold, salesStart: t.salesStart, salesEnd: t.salesEnd }))
      : [newTT({ name: "General Admission", price: "499", quantity: "200" })],
  );

  const [amenities, setAmenities] = useState<string[]>(initial.amenities ?? []);
  const [schedule, setSchedule] = useState<Row[]>(initial.schedule ?? []);
  const [lineup, setLineup] = useState<Row[]>(initial.lineup ?? []);
  const [faqs, setFaqs] = useState<Row[]>(initial.faqs ?? []);
  const [gallery, setGallery] = useState<Row[]>((initial.gallery ?? []).map((url) => ({ url })));
  const toggleAmenity = (k: string) => setAmenities((a) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]));

  const update = (key: string, patch: Partial<TT>) => setTickets((ts) => ts.map((t) => (t.key === key ? { ...t, ...patch } : t)));
  const ticketsJson = JSON.stringify(
    tickets.map((t) => ({ id: t.id, name: t.name, description: t.description, price: parseInt(t.price || "0", 10), quantity: parseInt(t.quantity || "0", 10), salesStart: t.salesStart, salesEnd: t.salesEnd })),
  );

  return (
    <form onSubmit={submitWith(action)} className="space-y-6">
      <input type="hidden" name="ticketTypes" value={ticketsJson} />
      <input type="hidden" name="amenities" value={JSON.stringify(amenities)} />
      <input type="hidden" name="schedule" value={JSON.stringify(schedule)} />
      <input type="hidden" name="lineup" value={JSON.stringify(lineup)} />
      <input type="hidden" name="faqs" value={JSON.stringify(faqs)} />
      <input type="hidden" name="gallery" value={JSON.stringify(gallery.map((g) => g.url))} />

      <Section step={1} title="Client" desc="Who is this event for? Pick an existing client or add a new one.">
        <div>
          <label className="label">Client *</label>
          <Select name="clientId" value={clientId} onChange={setClientId} ariaLabel="Client"
            options={[...clients.map((c) => ({ value: c.id, label: c.company || c.name, hint: c.company ? c.name : undefined })), { value: "__new", label: "+ Add new client" }]} />
        </div>
        {clientId === "__new" && (
          <div className="grid gap-4 rounded-xl border border-dashed border-white/15 p-4 sm:grid-cols-2">
            <div><label className="label">Contact name *</label><input name="newClientName" className="input" /></div>
            <div><label className="label">Company / organization</label><input name="newClientCompany" className="input" /></div>
            <div><label className="label">Email</label><input name="newClientEmail" type="email" className="input" /></div>
            <div><label className="label">Phone</label><input name="newClientPhone" className="input" /></div>
          </div>
        )}
      </Section>

      <Section step={2} title="Event details" desc="The basics guests see first on the event page.">
        <div>
          <label className="label">Event title *</label>
          <input name="title" className="input" value={title} required placeholder="e.g. Neon Nights Music Festival"
            onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} />
        </div>
        <div>
          <label className="label">Page URL *</label>
          <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-ink-900/80 focus-within:border-violet-500/60">
            <span className="border-r border-white/10 px-3 py-2.5 text-sm text-slate-500">/e/</span>
            <input name="slug" className="w-full bg-transparent px-3 py-2.5 text-sm text-white outline-none" value={slug} required
              onChange={(e) => { setSlug(slugify(e.target.value)); setSlugTouched(true); }} />
          </div>
        </div>
        <div><label className="label">Tagline</label><input name="tagline" className="input" defaultValue={initial.tagline} placeholder="One line that sells the event" /></div>
        <div>
          <label className="label">Category</label>
          <Select name="category" defaultValue={initial.category ? normalizeCategory(initial.category) : "Music"} ariaLabel="Category" options={EVENT_CATEGORIES.map((c) => ({ value: c, label: c }))} />
        </div>
        <div>
          <label className="label">Description *</label>
          <textarea name="description" rows={7} className="input" defaultValue={initial.description} required
            placeholder={"What's happening, line-up / speakers, schedule, what's included, rules (age limit, entry time)..."} />
        </div>
      </Section>

      <Section step={3} title="Date & venue" desc="Times are in Indian Standard Time (IST).">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><label className="label">Starts *</label><input name="startDate" type="datetime-local" className="input" defaultValue={initial.startDate} required /></div>
          <div><label className="label">Ends</label><input name="endDate" type="datetime-local" className="input" defaultValue={initial.endDate} /></div>
          <div><label className="label">Venue name *</label><input name="venue" className="input" defaultValue={initial.venue} required placeholder="e.g. Palace Grounds" /></div>
          <div><label className="label">City *</label><input name="city" className="input" defaultValue={initial.city} required placeholder="e.g. Bengaluru" /></div>
        </div>
        <div><label className="label">Full address</label><input name="address" className="input" defaultValue={initial.address} placeholder="Street, area, pincode" /></div>
      </Section>

      <Section step={4} title="Banner" desc="Upload the event poster/banner (wide image, 1600×900 or larger works best). Leave empty for a gradient cover.">
        <ImageUpload name="bannerUrl" value={banner} onChange={setBanner} />
        {!banner && <p className="flex items-center gap-2 text-xs text-slate-500"><ImageIcon className="size-4" />No banner → a colourful gradient cover is used.</p>}
      </Section>

      <Section step={5} title="Tickets" desc="Add tiers like Early Bird, General, VIP. Price 0 = free ticket. Optional sale dates open/close each tier automatically (IST).">
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.key} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <div className="flex items-start gap-3">
                <GripVertical className="mt-8 hidden size-4 shrink-0 text-slate-600 sm:block" />
                <div className="grid flex-1 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
                  <div><label className="label text-xs">Ticket name</label><input className="input" value={t.name} onChange={(e) => update(t.key, { name: e.target.value })} placeholder="e.g. VIP" /></div>
                  <div><label className="label text-xs">Price (₹)</label><input className="input" type="number" min={0} value={t.price} onChange={(e) => update(t.key, { price: e.target.value })} /></div>
                  <div><label className="label text-xs">Quantity</label><input className="input" type="number" min={Math.max(1, t.sold ?? 0)} value={t.quantity} onChange={(e) => update(t.key, { quantity: e.target.value })} /></div>
                  <div className="sm:col-span-3"><input className="input" value={t.description} onChange={(e) => update(t.key, { description: e.target.value })} placeholder="Short description (optional) - e.g. Includes front-row access & welcome drink" /></div>
                  <div><label className="label text-xs">On sale from <span className="text-slate-500">(optional)</span></label><input type="datetime-local" className="input" value={t.salesStart} onChange={(e) => update(t.key, { salesStart: e.target.value })} /></div>
                  <div className="sm:col-span-2"><label className="label text-xs">Sales end <span className="text-slate-500">(optional - e.g. Early Bird deadline)</span></label><input type="datetime-local" className="input" value={t.salesEnd} onChange={(e) => update(t.key, { salesEnd: e.target.value })} /></div>
                </div>
                <button type="button" className="btn btn-ghost mt-7 p-2 text-slate-400 hover:text-red-300 disabled:opacity-30"
                  disabled={tickets.length === 1 || (t.sold ?? 0) > 0} title={(t.sold ?? 0) > 0 ? "Tickets already sold" : "Remove"}
                  onClick={() => setTickets((ts) => ts.filter((x) => x.key !== t.key))}>
                  <Trash2 className="size-4" />
                </button>
              </div>
              {(t.sold ?? 0) > 0 && <p className="mt-2 pl-7 text-xs text-slate-500">{t.sold} sold</p>}
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => setTickets((ts) => [...ts, newTT()])}><Plus className="size-4" /> Add ticket type</button>
      </Section>

      <Section step={6} title="Event info" desc="Optional details shown as info cards on the event page. Leave blank to hide.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><label className="label">Gates open</label><input name="gatesOpen" className="input" defaultValue={initial.gatesOpen} placeholder="e.g. 4:30 PM" /></div>
          <div><label className="label">Age limit</label><input name="ageLimit" className="input" defaultValue={initial.ageLimit} placeholder="e.g. 18+ (valid ID required)" /></div>
          <div><label className="label">Language</label><input name="language" className="input" defaultValue={initial.language} placeholder="e.g. English, Hindi" /></div>
          <div><label className="label">Dress code</label><input name="dressCode" className="input" defaultValue={initial.dressCode} placeholder="e.g. Neon / Glow wear" /></div>
          <div><label className="label">Organizer contact email</label><input name="contactEmail" type="email" className="input" defaultValue={initial.contactEmail} placeholder="Shown publicly on the event page" /></div>
          <div><label className="label">Organizer contact phone / WhatsApp</label><input name="contactPhone" className="input" defaultValue={initial.contactPhone} placeholder="+91 …" /></div>
        </div>
      </Section>

      <Section step={7} title="Highlights & amenities" desc="Tick what's available at the venue.">
        <div className="flex flex-wrap gap-2">
          {AMENITIES.map((a) => {
            const on = amenities.includes(a.key);
            return (
              <button key={a.key} type="button" onClick={() => toggleAmenity(a.key)}
                className={cn("flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm transition duration-200 active:scale-95",
                  on ? "border-fuchsia-500/60 bg-fuchsia-500/15 text-white" : "border-white/10 text-slate-400 hover:border-white/25 hover:text-white")}>
                <AmenityIcon k={a.key} className="size-4" /> {a.label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section step={8} title="Schedule" desc="Agenda / timeline for the day. Shown as a timeline.">
        <ListEditor rows={schedule} setRows={setSchedule} addLabel="Add schedule item" blank={{ time: "", title: "", description: "" }}
          fields={[{ key: "time", placeholder: "Time e.g. 6:00 PM", span: "sm:col-span-2" }, { key: "title", placeholder: "Title e.g. Opening act", span: "sm:col-span-4" }, { key: "description", placeholder: "Short description (optional)" }]} />
      </Section>

      <Section step={9} title="Line-up & speakers" desc="Artists, performers, speakers or hosts.">
        <ListEditor rows={lineup} setRows={setLineup} addLabel="Add person" blank={{ name: "", role: "", imageUrl: "" }}
          fields={[{ key: "imageUrl", placeholder: "Photo", image: true }, { key: "name", placeholder: "Name" }, { key: "role", placeholder: "Role e.g. Headliner / Keynote" }]} />
      </Section>

      <Section step={10} title="Gallery" desc="Photos from the venue or previous editions. Upload several at once.">
        <GalleryEditor rows={gallery} setRows={setGallery} />
      </Section>

      <Section step={11} title="FAQs & policies" desc="Answer common questions and set the rules.">
        <ListEditor rows={faqs} setRows={setFaqs} addLabel="Add FAQ" blank={{ q: "", a: "" }}
          fields={[{ key: "q", placeholder: "Question" }, { key: "a", placeholder: "Answer", textarea: true }]} />
        <div><label className="label">Refund & cancellation policy</label><textarea name="refundPolicy" rows={3} className="input" defaultValue={initial.refundPolicy} placeholder="e.g. Tickets are non-refundable. Full refund if the event is cancelled." /></div>
        <div><label className="label">Entry rules & terms</label><textarea name="terms" rows={4} className="input" defaultValue={initial.terms} placeholder={"e.g. Valid ID required\nNo outside food or drinks\nRe-entry not permitted"} /></div>
      </Section>

      <Section step={12} title="Visibility" desc="Drafts are hidden from customers. Publish when the client approves.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[["DRAFT", "Draft", "Only you can preview it"], ["PUBLISHED", "Published", "Live - customers can book"]].map(([v, l, d]) => (
            <label key={v} className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 p-4 has-[:checked]:border-fuchsia-500/60 has-[:checked]:bg-fuchsia-500/10">
              <input type="radio" name="status" value={v} defaultChecked={(initial.status ?? "DRAFT") === v} className="mt-1 accent-fuchsia-500" />
              <span><span className="block font-medium text-white">{l}</span><span className="text-sm text-slate-400">{d}</span></span>
            </label>
          ))}
        </div>
      </Section>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-end gap-3 rounded-2xl border border-white/10 bg-ink-900/90 p-4 backdrop-blur-xl">
        {state.error && <p className="mr-auto text-sm text-red-300">{state.error}</p>}
        <button className="btn btn-primary px-8" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {initial.id ? "Save changes" : "Create event"}
        </button>
      </div>
    </form>
  );
}
