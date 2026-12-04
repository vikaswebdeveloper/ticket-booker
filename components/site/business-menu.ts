import {
  BarChart3, Building2, Globe, HelpCircle, Laugh, ListChecks, Music, Palette, Presentation, ScanLine, Ticket, Trophy, Users,
  type LucideIcon,
} from "lucide-react";

export type MenuItem = { href: string; title: string; desc: string; icon: LucideIcon };
export type MenuEntry = { label: string; href?: string; base?: string; items?: MenuItem[]; footer?: { href: string; label: string } };

/** Event types for the Solutions menu and page (`category` = the matching event category for live examples). */
export const SOLUTIONS = [
  { id: "concerts", title: "Concerts & festivals", desc: "Tiers, fan pits and fast gates", icon: Music, category: "Music",
    pitch: "Sell out big nights without chaos at the gate. Early-bird and VIP tiers sell side by side, and every QR code works exactly once.",
    points: ["Early bird, GA, VIP and fan-pit tiers with their own limits", "Gate staff scan in under a second, even offline", "Waitlist fills seats freed by cancellations"] },
  { id: "conferences", title: "Conferences & summits", desc: "Passes, student pricing, check-in", icon: Presentation, category: "Conferences",
    pitch: "From free student passes to paid delegate tickets, with a clean attendee list you can export for badges and follow-ups.",
    points: ["Free and paid passes in one booking", "Coupons for partners and speakers' guests", "CSV export for badges, CRM and certificates"] },
  { id: "workshops", title: "Workshops & classes", desc: "Small batches, exact seats", icon: Palette, category: "Workshops",
    pitch: "Small, hands-on sessions where every seat counts. Capacity is locked per booking, so you never take one person too many.",
    points: ["Exact seat limits with oversell protection", "Sale windows that open and close on time", "Easy cancellations with a 50% refund rule"] },
  { id: "comedy", title: "Comedy & shows", desc: "Front rows, free open mics", icon: Laugh, category: "Comedy",
    pitch: "Paid specials and free open-mic nights alike. Guests book in seconds on their phones and walk in with a QR code.",
    points: ["Front-row and standard tiers", "Free entries with a real ticket and limit", "Complimentary passes for press and guests"] },
  { id: "sports", title: "Sports & runs", desc: "Categories, big crowds", icon: Trophy, category: "Sports",
    pitch: "Runs, rides and screenings with thousands of participants. Several gates can scan at once, online or offline.",
    points: ["5K / 10K style categories as ticket types", "Multiple scanner staff, each limited to their event", "Live check-in counts on the dashboard"] },
] as const;

/** Business navbar: Product and Solutions mega menus, Pricing link, Help menu. */
export const BUSINESS_MENU: MenuEntry[] = [
  {
    label: "Product", base: "/business/features",
    items: [
      { href: "/business/features#event-pages", title: "Event pages", desc: "Pages that sell, on any phone", icon: Globe },
      { href: "/business/features#ticketing", title: "Ticketing & payments", desc: "Tiers, coupons, UPI and cards", icon: Ticket },
      { href: "/business/features#check-in", title: "QR check-in", desc: "1-second scans, works offline", icon: ScanLine },
      { href: "/business/features#insights", title: "Dashboard & reports", desc: "Live sales, payouts, CSV exports", icon: BarChart3 },
      { href: "/business/features#client-portal", title: "Client portal", desc: "Live results for your clients", icon: Users },
    ],
    footer: { href: "/business/features", label: "See all features" },
  },
  {
    label: "Solutions", base: "/business/solutions",
    items: SOLUTIONS.map((s) => ({ href: `/business/solutions#${s.id}`, title: s.title, desc: s.desc, icon: s.icon })),
  },
  { label: "Pricing", href: "/business/pricing" },
  {
    label: "Help",
    items: [
      { href: "/business#how-it-works", title: "How it works", desc: "From details to doors open", icon: ListChecks },
      { href: "/business/pricing#faq", title: "FAQs", desc: "Answers to common questions", icon: HelpCircle },
      { href: "/business/about", title: "About us", desc: "Who we are and how we work", icon: Building2 },
    ],
  },
];
