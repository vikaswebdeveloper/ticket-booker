import type { Metadata } from "next";
import { Download, ShieldCheck, TicketX } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { FindForm } from "./find-form";

export const metadata: Metadata = { title: "Manage my booking", robots: { index: false } };

export default function ManageBooking() {
  return (
    <>
      <PageHero
        eyebrow="Manage my booking"
        title={<>Find your <span className="gradient-text">tickets</span></>}
        subtitle="View or download your QR tickets, or request a cancellation. Enter the details you used when booking."
      />
      <section className="container-x grid max-w-5xl gap-8 pb-24 lg:grid-cols-[1.3fr_1fr]">
        <FindForm />
        <div className="space-y-3">
          {[
            { icon: Download, t: "View & download tickets", d: "Open your QR tickets again, print them or save them as PDF." },
            { icon: TicketX, t: "Request a cancellation", d: "Possible up to 48 hours before the event. Approved cancellations are refunded 50%." },
            { icon: ShieldCheck, t: "Your booking is protected", d: "Booking ID, email and phone must all match, so nobody else can open or cancel your tickets." },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="card flex gap-4 p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500/20 to-pink-500/20 ring-1 ring-white/10"><Icon className="size-5 text-fuchsia-300" /></span>
              <div><p className="font-semibold text-white">{t}</p><p className="mt-1 text-sm text-slate-400">{d}</p></div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
