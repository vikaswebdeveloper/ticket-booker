import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Shipping & Delivery Policy" };

export default function DeliveryPolicy() {
  return (
    <LegalPage
      title="Shipping & Delivery Policy"
      intro={`${site.name} sells digital event tickets. No physical goods are shipped.`}
      sections={[
        { h: "How tickets are delivered", body: <ul><li>Tickets are delivered <b>digitally and instantly</b> after successful payment, on your secure ticket page showing a unique QR code for each ticket.</li><li>You can save the page, take a screenshot, or print it / save it as PDF.</li></ul> },
        { h: "Delivery timeline", body: <p>Immediately after payment confirmation - normally within seconds. In rare cases of bank delays, confirmation can take up to 30 minutes. If you do not receive your tickets, contact us with your payment reference.</p> },
        { h: "No physical shipping", body: <p>We do not ship physical tickets or merchandise. No shipping charges apply.</p> },
        { h: "Services for organizers", body: <p>Event page setup for organizers is delivered online, typically within 24 hours of receiving complete event details.</p> },
        { h: "Contact", body: <p>Email <a href={`mailto:${site.legal.supportEmail}`}>{site.legal.supportEmail}</a> or call {site.phone}.</p> },
      ]}
    />
  );
}
