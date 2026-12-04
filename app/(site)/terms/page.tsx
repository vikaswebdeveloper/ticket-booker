import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/site/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function Terms() {
  const n = site.name;
  return (
    <LegalPage
      title="Terms & Conditions"
      intro={`These Terms govern your use of ${n} (the "Platform"), operated by ${site.legal.entityName}. By browsing the Platform, booking a ticket, or using our services as an event organizer, you agree to these Terms.`}
      sections={[
        { h: "Who we are and what we do", body: <><p>{n} is a ticketing technology platform. We build event pages on behalf of event organizers (&quot;Organizers&quot;), sell tickets to attendees (&quot;Customers&quot;) and provide QR-code based entry check-in.</p><p><b>We are not the organizer of the events listed.</b> Each event is organized, managed and delivered by its Organizer, who is responsible for the event, its content, safety, permissions and any statements made about it.</p></> },
        { h: "Eligibility & accounts", body: <ul><li>You must be at least 18 years old, or book with the consent of a parent/guardian.</li><li>Organizer and scanner-staff accounts are personal. Keep your login details confidential; you are responsible for activity under your account.</li><li>We may suspend accounts that are misused or that violate these Terms.</li></ul> },
        { h: "Booking tickets", body: <ul><li>Ticket prices are set by the Organizer and shown in Indian Rupees (INR), inclusive of applicable taxes unless stated otherwise.</li><li>A booking is confirmed only after successful payment. Seats are held for up to 5 minutes during checkout.</li><li>Each ticket carries a unique QR code valid for <b>one entry only</b>. Duplicated or screenshot-shared tickets will be rejected after the first scan.</li><li>Please check event details (date, venue, age limits, rules) before booking. The Organizer&apos;s event-specific rules shown on the event page form part of your booking.</li></ul> },
        { h: "Payments", body: <><p>Payments are processed securely by <b>Razorpay Software Pvt. Ltd.</b>, an RBI-authorised payment aggregator. We do not see or store your card, UPI PIN or net-banking credentials.</p><p>Using Razorpay Route, the ticket amount less our platform fee and Razorpay&apos;s payment gateway charges is transferred to the Organizer&apos;s verified account, and released after the event. Customers pay only the ticket price shown.</p></> },
        { h: "Cancellations, changes & refunds", body: <p>You may request to cancel tickets up to 48 hours before the event; approved cancellations are refunded at 50% of the ticket price. Full details are in our <Link href="/refund-policy">Refund & Cancellation Policy</Link>.</p> },
        { h: "Entry to the venue", body: <ul><li>Entry is subject to a valid QR ticket, the Organizer&apos;s rules and venue security checks. Carry a valid photo ID where required.</li><li>The Organizer and venue may refuse entry for misconduct, intoxication, prohibited items or safety reasons, without refund.</li></ul> },
        { h: "Organizer obligations", body: <ul><li>Organizers must provide accurate event information and hold all permissions and licenses required to conduct the event.</li><li>Organizers must complete KYC with Razorpay to receive payouts and are responsible for their own taxes on ticket revenue.</li><li>Organizers must honour refunds owed to Customers if an event is cancelled, postponed or materially changed.</li></ul> },
        { h: "Acceptable use", body: <p>You agree not to resell tickets above face value where prohibited, use bots or automated scripts to book tickets, attempt to bypass security, forge or duplicate tickets, or use the Platform for any unlawful purpose.</p> },
        { h: "Intellectual property", body: <p>The Platform, its design and software belong to {n}. Event names, artwork and logos belong to their respective Organizers. You may not copy or reuse them without permission.</p> },
        { h: "Limitation of liability", body: <p>To the extent permitted by law, {n}&apos;s liability for any claim relating to a booking is limited to the platform fee we received for that booking. We are not liable for the conduct, quality, cancellation or safety of events, which remain the Organizer&apos;s responsibility.</p> },
        { h: "Governing law", body: <p>These Terms are governed by the laws of India. Courts at {site.legal.jurisdictionCity} shall have exclusive jurisdiction.</p> },
        { h: "Changes to these Terms", body: <p>We may update these Terms from time to time. The &quot;Last updated&quot; date shows the latest version. Continued use of the Platform means you accept the updated Terms.</p> },
      ]}
    />
  );
}
