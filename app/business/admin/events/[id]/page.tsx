import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, IndianRupee, Rocket, Ticket, Trash2, UserCheck, Users, RotateCcw } from "lucide-react";
import { db } from "@/lib/db";
import { toISTInput } from "@/lib/utils";
import { eventExtras } from "@/lib/event-extras";
import { dailySales, SERIES, SERIES_REST, topWithOther } from "@/lib/stats";
import { BarList, Donut, SalesAreaChart } from "@/components/admin/charts";
import { PageHeader, StatCard, StatusBadge } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { CopyLink } from "@/components/admin/copy-link";
import { SourceSales } from "@/components/admin/source-sales";
import { ShareLinks } from "@/components/admin/share-links";
import { salesBySource } from "@/lib/source-stats";
import { audienceCounts } from "@/lib/broadcast";
import { BroadcastPanel } from "@/components/admin/broadcast-panel";
import { EventForm } from "../event-form";
import { CancelEvent } from "./cancel-event";
import { recentRefunds } from "@/lib/refund-feed";
import { RefundsList } from "@/components/admin/refunds-list";
import { formatPaise } from "@/lib/utils";
import { deleteEvent, setEventStatus } from "../actions";

export default async function EditEventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  const [event, clients, revenue, checkedIn, bookings] = await Promise.all([
    db.event.findUnique({ where: { id }, include: { client: true, ticketTypes: { orderBy: { sortOrder: "asc" } } } }),
    db.client.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, company: true } }),
    db.booking.aggregate({ where: { eventId: id, status: { in: ["CONFIRMED", "REFUNDED"] } }, _sum: { total: true, refundedAmount: true } }),
    db.ticket.count({ where: { eventId: id, cancelledAt: null, checkedInAt: { not: null } } }),
    db.booking.findMany({ where: { eventId: id, status: "CONFIRMED", createdAt: { gte: new Date(Date.now() - 30 * 86400000) } }, select: { createdAt: true, quantity: true, total: true } }),
  ]);
  if (!event) notFound();
  const sold = event.ticketTypes.reduce((s, t) => s + t.sold, 0);
  const cap = event.ticketTypes.reduce((s, t) => s + t.quantity, 0);
  const published = event.status === "PUBLISHED";
  const [activeSold, cancelledTickets, refundRows, toRefund, paidOrders] = await Promise.all([
    db.ticket.count({ where: { eventId: id, cancelledAt: null, booking: { status: "CONFIRMED", comp: false } } }),
    db.ticket.count({ where: { eventId: id, cancelledAt: { not: null } } }),
    recentRefunds({ eventId: id, take: 8 }),
    db.booking.count({ where: { eventId: id, status: { in: ["CONFIRMED", "NEEDS_REFUND"] } } }),
    db.booking.count({ where: { eventId: id, status: "CONFIRMED", comp: false, total: { gt: 0 } } }),
  ]);
  const [sources, audience, broadcasts] = await Promise.all([
    salesBySource({ eventId: event.id }),
    audienceCounts(event.id, event.ticketTypes.map((t) => t.id)),
    db.broadcast.findMany({ where: { eventId: event.id }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  const extras = eventExtras(event);

  return (
    <>
      {saved && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="size-4" /> Event saved.
        </div>
      )}
      <PageHeader
        title={event.title}
        subtitle={`/e/${event.slug}`}
        actions={<>
          <StatusBadge status={event.status} />
          <CopyLink path={`/e/${event.slug}`} />
          <Link href={`/e/${event.slug}`} target="_blank" className="btn btn-secondary"><Eye className="size-4" />{published ? "View page" : "Preview"}</Link>
          <Link href={`/business/admin/attendees?event=${event.id}`} className="btn btn-secondary"><Users className="size-4" />Attendees</Link>
          {event.status === "CANCELLED" ? null : published ? (
            <ConfirmButton className="btn btn-secondary" message="Unpublish this event? Customers won't be able to see or book it."
              action={setEventStatus.bind(null, event.id, "DRAFT")}><EyeOff className="size-4" />Unpublish</ConfirmButton>
          ) : (
            <ConfirmButton className="btn btn-primary" message="Publish this event? It will be live for customers."
              action={setEventStatus.bind(null, event.id, "PUBLISHED")}><Rocket className="size-4" />Publish</ConfirmButton>
          )}
        </>}
      />
      {!event.client.razorpayAccountId && event.ticketTypes.some((t) => t.price > 0) && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
          <span>⚠ This client has no Razorpay linked account yet - ticket money will settle to <b>your</b> account and you&apos;ll need to pay them manually.</span>
          <Link href="/business/admin/clients" className="ml-auto font-semibold underline">Add payout account</Link>
        </div>
      )}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Tickets sold" value={`${activeSold} / ${cap}`} icon={Ticket} hint={cancelledTickets ? `${cancelledTickets} cancelled` : undefined} />
        <StatCard label="Checked in" value={checkedIn} icon={UserCheck} hint={activeSold ? `${Math.round((checkedIn / activeSold) * 100)}% of sold` : undefined} />
        <StatCard label="Revenue (net)" value={formatPaise((revenue._sum.total ?? 0) * 100 - (revenue._sum.refundedAmount ?? 0))} icon={IndianRupee} hint={`${formatPaise((revenue._sum.total ?? 0) * 100)} before refunds`} />
        <StatCard label="Refunded" value={formatPaise(revenue._sum.refundedAmount ?? 0)} icon={RotateCcw} hint={`${cancelledTickets} ticket${cancelledTickets === 1 ? "" : "s"} cancelled`} />
      </div>
      {(activeSold > 0 || cancelledTickets > 0) && (
        <div className="mb-8 space-y-6">
          <section className="card animate-fade-up p-5 sm:p-6"><SalesAreaChart data={dailySales(bookings, 30)} height={200} /></section>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="card animate-fade-up p-5 [animation-delay:100ms]">
              <h2 className="mb-4 font-display font-semibold text-white">Sold by ticket type</h2>
              <Donut size={140} thickness={16} centerLabel="sold" segments={topWithOther(event.ticketTypes, (t) => t.sold, (t) => t.name)} />
            </section>
            <section className="card animate-fade-up p-5 [animation-delay:200ms]">
              <h2 className="mb-4 font-display font-semibold text-white">Check-in</h2>
              <Donut size={140} thickness={16} centerLabel="tickets" segments={[
                { label: "Checked in", value: checkedIn, color: SERIES[2] },
                { label: "Not arrived", value: Math.max(0, activeSold - checkedIn), color: SERIES_REST },
                { label: "Cancelled / refunded", value: cancelledTickets, color: SERIES[1] },
              ]} />
            </section>
            <section className="card animate-fade-up p-5 [animation-delay:300ms]">
              <h2 className="mb-4 font-display font-semibold text-white">Capacity by tier</h2>
              <BarList rows={event.ticketTypes.map((t) => ({ label: t.name, value: t.sold, max: t.quantity, sub: `/ ${t.quantity}` }))} />
            </section>
          </div>
          <SourceSales rows={sources} />
          {(refundRows.length > 0 || cancelledTickets > 0) && <RefundsList rows={refundRows} showEvent={false} totalPaise={revenue._sum.refundedAmount ?? 0} tickets={cancelledTickets} />}
        </div>
      )}
      <ShareLinks slug={event.slug} />
      <BroadcastPanel eventId={event.id} types={event.ticketTypes.map((t) => ({ id: t.id, name: t.name }))} counts={audience} past={broadcasts} />
      <EventForm
        clients={clients}
        initial={{
          id: event.id, title: event.title, slug: event.slug, tagline: event.tagline ?? "", description: event.description,
          category: event.category, startDate: toISTInput(event.startDate), endDate: toISTInput(event.endDate),
          venue: event.venue, address: event.address ?? "", city: event.city, bannerUrl: event.bannerUrl ?? "",
          status: event.status, clientId: event.clientId,
          ticketTypes: event.ticketTypes.map((t) => ({ ...t, salesStart: toISTInput(t.salesStart), salesEnd: toISTInput(t.salesEnd) })),
          gatesOpen: event.gatesOpen ?? "", ageLimit: event.ageLimit ?? "", language: event.language ?? "", dressCode: event.dressCode ?? "",
          contactEmail: event.contactEmail ?? "", contactPhone: event.contactPhone ?? "", terms: event.terms ?? "", refundPolicy: event.refundPolicy ?? "",
          ...extras,
        }}
      />
      <CancelEvent eventId={event.id} title={event.title} cancelled={event.status === "CANCELLED"} toRefund={toRefund} paidOrders={paidOrders} />
      <div className="card mt-6 flex flex-wrap items-center justify-between gap-4 border-red-500/20 p-6">
        <div>
          <h3 className="font-semibold text-white">Delete event</h3>
          <p className="text-sm text-slate-400">Permanently removes the event, all bookings and tickets. This cannot be undone.</p>
        </div>
        <ConfirmButton className="btn btn-danger" message={`Delete "${event.title}" and all ${sold} tickets permanently?`} action={deleteEvent.bind(null, event.id)}>
          <Trash2 className="size-4" />Delete event
        </ConfirmButton>
      </div>
    </>
  );
}
