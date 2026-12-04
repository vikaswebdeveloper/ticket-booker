import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Refund & Cancellation Policy" };

export default function RefundPolicy() {
  return (
    <LegalPage
      title="Refund & Cancellation Policy"
      intro={`This policy explains when tickets booked on ${site.name} can be cancelled and how refunds work.`}
      sections={[
        { h: "Cancelling your tickets", body: <ul><li>You can request to cancel <b>one or more tickets</b> of your booking from your ticket page (“Request a cancellation”), up to <b>48 hours before the event starts</b>. After that, tickets cannot be cancelled.</li><li>Every request is <b>reviewed by the organizer</b>. Nothing is refunded until the request is approved; your tickets stay valid while it is under review.</li><li>If approved, you receive a refund of <b>50% of the price paid for each cancelled ticket</b> (rounded down to the nearest rupee). The cancelled tickets&apos; QR codes stop working immediately and the seats may be sold to someone else.</li><li>Tickets that have already been scanned at the entrance cannot be cancelled.</li></ul> },
        { h: "Event cancelled by the organizer", body: <p>If an event is cancelled, you will receive a <b>full refund of the ticket price</b> to your original payment method. You do not need to apply - refunds are initiated automatically.</p> },
        { h: "Event postponed or materially changed", body: <p>If the date, venue or headline content changes significantly, your ticket remains valid for the new date. If you cannot attend, you may request a full refund within 7 days of the change being announced.</p> },
        { h: "Payment taken but no ticket issued", body: <p>If money was deducted but your booking failed or tickets sold out during payment, the full amount is refunded automatically within <b>5-7 working days</b>.</p> },
        { h: "Refund timelines", body: <ul><li>Approved refunds are processed through Razorpay to the original payment method.</li><li>UPI / wallets: usually 2-4 working days. Cards / net banking: 5-7 working days, depending on your bank.</li><li>Once refunded, the tickets&apos; QR codes are cancelled and will not work at entry.</li></ul> },
        { h: "Non-refundable cases", body: <ul><li>Not attending, arriving late, or being refused entry for violating event rules.</li><li>Tickets purchased from unauthorised resellers.</li></ul> },
        { h: "Contact", body: <p>Questions about a refund? Email <a href={`mailto:${site.legal.supportEmail}`}>{site.legal.supportEmail}</a> or call {site.phone}.</p> },
      ]}
    />
  );
}
