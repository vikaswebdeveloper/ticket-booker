import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { Reveal } from "@/components/motion/reveal";
import { FeeCalculator } from "@/components/site/fee-calculator";

export const metadata: Metadata = { title: "Pricing" };

const PLATFORM_PERCENT = 2;
const FREE_EVENT_FEE = "₹1,000";

const included = [
  "Your event page, set up for you within hours", "Unlimited tickets and ticket types", "QR tickets by email for every guest",
  "Phone scanner that works offline", "Coupons, waitlist and cancellations", "Live sales dashboard and reports", "Client portal and payouts straight to your bank",
];

const faqs = [
  ["How do I get my event live?", "Just send us your event details through the contact form - name, date, venue, ticket types, prices and a banner. We set up and publish your page, usually within a few hours."],
  ["How do guests receive their tickets?", "Right after booking, guests land on their ticket page with a unique QR code per ticket. They can save, screenshot or print it."],
  ["What happens if someone shares a screenshot of their QR?", "Each code works exactly once. The second scan is instantly flagged as 'Already checked in' along with the time of the first scan."],
  ["Do I need special scanning hardware?", "No. Any modern smartphone with a camera works as a scanner - no app install needed."],
  ["How much does it cost?", `${PLATFORM_PERCENT}% of each paid ticket plus Razorpay's payment fee, taken automatically from the sales. No setup fee, no monthly fee. Events with only free tickets have a one-time ${FREE_EVENT_FEE} maintenance fee.`],
  ["When do I receive the money?", "Ticket money goes to your bank through Razorpay Route, minus the fees, and is released 2 days after your event ends."],
  ["Are prices inclusive of GST?", "Our fee and the free-event fee are exclusive of 18% GST. A GST invoice is provided."],
  ["Can I change event details after publishing?", "Yes. Just tell us what to update - date, venue, ticket tiers - and changes go live immediately."],
];

export default function PricingPage() {
  return (
    <>
      <PageHero
        eyebrow="Pricing"
        title={<>Simple pricing. <span className="gradient-text">No surprises.</span></>}
        subtitle="One price for every event: 2% per ticket plus the payment fee. No plans, no setup fee, no hidden charges."
      />
      <section className="container-x pb-24">
        <Reveal variant="scale">
          <div className="border-spin mx-auto grid max-w-5xl grid-cols-1 gap-8 rounded-3xl p-6 shadow-2xl shadow-fuchsia-900/30 sm:p-10 lg:grid-cols-[1fr_1.05fr]">
            <div>
              <p className="eyebrow">One simple price</p>
              <p className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-6xl font-bold text-white">{PLATFORM_PERCENT}%</span>
                <span className="text-slate-400">per ticket + Razorpay fee</span>
              </p>
              <p className="mt-3 text-slate-300">No setup fee. No plans. No monthly fee. We only earn when you sell.</p>
              <p className="mt-2 text-sm text-fuchsia-300">Free events: one-time {FREE_EVENT_FEE} maintenance fee.</p>
              <ul className="mt-7 space-y-3">
                {included.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-sm text-slate-300"><Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />{f}</li>
                ))}
              </ul>
              <Link href="/business/contact" className="btn btn-primary mt-8 w-full py-3 sm:w-auto sm:px-8">Launch your event</Link>
            </div>
            <div>
              <h2 className="mb-3 font-display text-lg font-semibold text-white">What will I receive?</h2>
              <FeeCalculator platformPercent={PLATFORM_PERCENT} />
            </div>
          </div>
        </Reveal>
        <p className="mt-8 text-center text-sm text-slate-500">All amounts in INR. Our fee and the free-event fee are exclusive of GST.</p>
      </section>

      <section id="faq" className="container-x max-w-3xl scroll-mt-28 pb-24">
        <h2 className="h2 text-center">Frequently asked questions</h2>
        <div className="mt-12 space-y-3">
          {faqs.map(([q, a], i) => (
            <Reveal key={q} delay={i * 70}>
            <details className="card group p-6 transition hover:border-violet-400/30 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer items-center justify-between gap-4 font-semibold text-white">
                {q}
                <ChevronDown className="size-5 shrink-0 text-slate-400 transition group-open:rotate-180" />
              </summary>
              <p className="animate-fade-in mt-4 leading-relaxed text-slate-400">{a}</p>
            </details>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
