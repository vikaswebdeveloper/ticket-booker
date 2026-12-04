import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./logo";
import { site } from "@/lib/site";
import { CTA } from "./cta";
import { citiesWithEvents } from "@/lib/public-cache";
import { citySlug } from "@/lib/cities";

const legal = { title: "Legal", links: [["Terms & Conditions", "/terms"], ["Privacy Policy", "/privacy"], ["Refund Policy", "/refund-policy"], ["Shipping & Delivery", "/delivery-policy"]] };

/** Customer site and business site (/business) each get their own footer. */
const COLS = {
  customer: [
    { title: "Explore", links: [["All events", "/events"], ["Manage my booking", "/manage-booking"]] },
    { title: "Organizers", links: [["List your event", "/business"], ["Pricing", "/business/pricing"], ["Log in", "/business/login"]] },
    legal,
  ],
};
const BUSINESS_LINKS = [["Features", "/business/features"], ["Pricing", "/business/pricing"], ["About", "/business/about"], ["Contact", "/business/contact"], ["Log in", "/business/login"], ["Browse events", "/"]];
const BLURB = {
  customer: "Concerts, conferences, workshops and more. Book in seconds and get your QR ticket instantly - no printing, no queues.",
};

/** Business site: call-to-action band + slim footer (one row of links, legal links in the bottom bar). */
function BusinessFooter() {
  return (
    <>
      <CTA />
      <footer className="relative border-t border-white/10 bg-ink-900/50 print:hidden">
        <div className="container-x flex flex-col gap-8 py-10 lg:flex-row lg:items-center lg:justify-between">
          <Logo href="/business" tag="Business" />
          <nav aria-label="Business site" className="flex flex-wrap gap-x-7 gap-y-3">
            {BUSINESS_LINKS.map(([label, href]) => <Link key={href} href={href} className="text-sm text-slate-400 transition hover:text-white">{label}</Link>)}
          </nav>
        </div>
        <div className="container-x flex flex-col gap-4 border-t border-white/10 py-6 text-sm text-slate-500 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <p>© {new Date().getFullYear()} {site.name}</p>
            {legal.links.map(([label, href]) => <Link key={href} href={href} className="transition hover:text-white">{label}</Link>)}
          </div>
          <div className="flex flex-wrap gap-5">
            <span className="flex items-center gap-1.5"><Mail className="size-4" />{site.email}</span>
            <span className="flex items-center gap-1.5"><Phone className="size-4" />{site.phone}</span>
          </div>
        </div>
      </footer>
    </>
  );
}

export async function Footer({ variant = "customer" }: { variant?: "customer" | "business" }) {
  if (variant === "business") return <BusinessFooter />;
  // "Popular cities" links to the /events/<city> pages (helps visitors and search engines)
  const top = (await citiesWithEvents()).slice(0, 5);
  const cols = top.length
    ? [COLS.customer[0], { title: "Popular cities", links: top.map((c) => [`Events in ${c.name}`, `/events/${citySlug(c.name)}`]) }, ...COLS.customer.slice(1)]
    : COLS.customer;
  return (
    <footer className="relative border-t border-white/10 bg-ink-900/50 print:hidden">
      <div className="container-x grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <Logo href="/" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">{BLURB.customer}</p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <h4 className="text-sm font-semibold text-white">{c.title}</h4>
            <ul className="mt-4 space-y-2.5">
              {c.links.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} className="text-sm text-slate-400 transition hover:text-white">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="container-x flex flex-col gap-4 border-t border-white/10 py-6 text-sm text-slate-500 md:flex-row md:items-center md:justify-between">
        <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
        <div className="flex flex-wrap gap-5">
          <span className="flex items-center gap-1.5"><Mail className="size-4" />{site.email}</span>
          <span className="flex items-center gap-1.5"><Phone className="size-4" />{site.phone}</span>
          <span className="flex items-center gap-1.5"><MapPin className="size-4" />{site.address}</span>
        </div>
      </div>
    </footer>
  );
}
