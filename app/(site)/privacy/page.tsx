import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Privacy() {
  const n = site.name;
  return (
    <LegalPage
      title="Privacy Policy"
      intro={`This policy explains what personal data ${n} collects, why, and how we protect it, in line with the Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000.`}
      sections={[
        { h: "Data we collect", body: <ul><li><b>Customers:</b> name, email, phone number, tickets booked, and check-in time.</li><li><b>Organizers:</b> contact name, organization, email, phone, and the Razorpay linked-account ID used for payouts.</li><li><b>Enquiries:</b> details you submit through the contact form.</li><li><b>Technical:</b> IP address and basic logs, used only for security (e.g. preventing fraud and brute-force attacks).</li></ul> },
        { h: "Payment data", body: <p>Payments are handled by Razorpay. <b>We never receive or store card numbers, UPI PINs, CVV or bank passwords.</b> Organizer bank and KYC details are submitted directly to Razorpay and are not stored by us. We only keep payment reference IDs to confirm and refund bookings.</p> },
        { h: "Why we use your data", body: <><ul><li>To issue and deliver your QR tickets and verify them at entry.</li><li>To share attendee details with the Organizer of the event you booked, so they can manage the event.</li><li>To process payments, refunds and payouts.</li><li>To respond to your enquiries and provide support.</li><li>To keep the Platform secure and comply with law.</li></ul><p>We do not sell your personal data or use it for third-party advertising.</p></> },
        { h: "Who we share it with", body: <ul><li><b>The event Organizer</b> - your booking details for that event.</li><li><b>Razorpay</b> - to process payments and refunds.</li><li><b>Hosting/infrastructure providers</b> - under confidentiality obligations.</li><li><b>Authorities</b> - only when required by law.</li></ul> },
        { h: "Cookies", body: <p>We use only essential cookies: one to keep owners and scanner staff signed in, and local browser storage to remember your day/night theme. We do not use tracking or advertising cookies.</p> },
        { h: "Security", body: <p>We use HTTPS encryption, hashed passwords, signed and expiring sessions, rate limiting, strict security headers and role-based access (scanner staff can only verify tickets). No system is 100% secure, but we work hard to protect your data and will notify affected users of any breach as required by law.</p> },
        { h: "How long we keep data", body: <p>Booking records are kept for as long as needed for the event, refunds and legal/tax obligations (generally up to 8 years for financial records), then deleted or anonymised.</p> },
        { h: "Your rights", body: <p>You can ask us to access, correct or delete your personal data, or withdraw consent, by emailing <a href={`mailto:${site.legal.grievanceEmail}`}>{site.legal.grievanceEmail}</a>. Some data may need to be retained for legal reasons. You may also contact the Data Protection Board of India.</p> },
        { h: "Children", body: <p>The Platform is not directed at children under 18. Bookings for minors must be made by a parent or guardian.</p> },
        { h: "Changes", body: <p>We may update this policy. The &quot;Last updated&quot; date shows the current version.</p> },
      ]}
    />
  );
}
