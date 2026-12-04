"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BadgePercent, BarChart3, CalendarDays, History, ClipboardList, ListOrdered, Inbox, LayoutDashboard, Menu, ChevronLeft, Receipt, Ticket, ScanLine, TicketX, X,
} from "lucide-react";
import { Logo } from "@/components/site/logo";
import { ProfileMenu } from "./profile-menu";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/business/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/business/admin/events", label: "Events", icon: CalendarDays },
  { href: "/business/admin/attendees", label: "Attendees", icon: ClipboardList },
  { href: "/business/admin/orders", label: "Orders & payments", icon: Receipt },
  { href: "/business/admin/cancellations", label: "Cancellations", icon: TicketX },
  { href: "/business/admin/coupons", label: "Coupons", icon: BadgePercent },
  { href: "/business/admin/waitlist", label: "Waitlist", icon: ListOrdered },
  { href: "/business/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/business/admin/activity", label: "Activity", icon: History },
  { href: "/business/admin/scan", label: "Scanner", icon: ScanLine },
  { href: "/business/admin/messages", label: "Enquiries", icon: Inbox },
];

/**
 * Label shown beside an icon when the sidebar is collapsed (hover / keyboard focus). Positioned against
 * the screen (fixed), so the scrolling link list cannot clip it.
 */
function Tip({ tip }: { tip: { label: string; top: number } | null }) {
  if (!tip) return null;
  return (
    <span role="tooltip" style={{ top: tip.top, left: "calc(var(--sidebar-w) + 0.75rem)" }}
      className="sidebar-tip pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-ink-800 px-2.5 py-1.5 text-xs font-medium text-white shadow-xl">
      {tip.label}
    </span>
  );
}

export function Sidebar({ unread, pendingCancels = 0, openErrors = 0, email }: { unread: number; pendingCancels?: number; openErrors?: number; email?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null);

  useEffect(() => setCollapsed(document.documentElement.dataset.sidebar === "collapsed"), []);
  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    if (next) document.documentElement.dataset.sidebar = "collapsed";
    else delete document.documentElement.dataset.sidebar;
    try { localStorage.setItem("sidebar", next ? "collapsed" : "open"); } catch {}
  };

  /**
   * Icons keep exactly the same position in both states (same padding); only the text
   * fades and slides, while the aside's width animates. So collapsing looks smooth.
   */
  const content = (mini: boolean) => {
    const item = "group relative flex items-center gap-2.5 rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors duration-200";
    const label = (show: boolean) =>
      cn("overflow-hidden whitespace-nowrap transition-[max-width,opacity,transform] duration-300 ease-[cubic-bezier(.2,.7,.2,1)]",
        show ? "max-w-44 translate-x-0 opacity-100 delay-75" : "max-w-0 -translate-x-1 opacity-0");
    return (
      <div className="flex h-full flex-col px-3 pt-4">
        <div className="flex items-center justify-between px-1">
          <Link href="/business" aria-label="Tixora Business home" className="group flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 shadow-lg shadow-fuchsia-900/40 transition duration-500 group-hover:rotate-[14deg] group-hover:scale-110">
              <Ticket className="size-5 text-snow" strokeWidth={2.4} />
            </span>
            <span className={cn("flex flex-col", label(!mini))}>
              <span className="font-display text-lg font-bold leading-none tracking-tight text-white">Tixora</span>
              <span className="mt-1 text-[11px] font-semibold uppercase leading-none tracking-[0.2em] text-fuchsia-300">Business</span>
            </span>
          </Link>
          <button className="btn btn-ghost p-1.5 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
        </div>

        <div className="h-6" aria-hidden />
        {/* scrolls when the screen is short; the header stays in place */}
        <nav className="panel-scroll -mr-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain pb-4 pr-2" onScroll={() => setTip(null)}>
          {nav.map(({ href, label: text, icon: Icon, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            const n = href === "/business/admin/messages" ? unread : href === "/business/admin/cancellations" ? pendingCancels : href === "/business/admin/activity" ? openErrors : 0;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-label={mini ? text : undefined}
                onMouseEnter={(e) => mini && setTip({ label: text, top: e.currentTarget.getBoundingClientRect().top + e.currentTarget.offsetHeight / 2 })}
                onMouseLeave={() => setTip(null)}
                onFocus={(e) => mini && setTip({ label: text, top: e.currentTarget.getBoundingClientRect().top + e.currentTarget.offsetHeight / 2 })}
                onBlur={() => setTip(null)}
                className={cn(item, active ? "bg-gradient-to-r from-violet-600/25 to-fuchsia-600/5 text-white ring-1 ring-violet-500/30" : "text-slate-400 hover:bg-white/5 hover:text-white")}
              >
                <Icon className={cn("size-4 shrink-0 transition group-hover:scale-110", active && "text-fuchsia-300")} />
                <span className={label(!mini)}>{text}</span>
                {n > 0 && (
                  <span className={cn("rounded-full bg-fuchsia-600 px-1.5 py-px text-[10px] font-semibold text-snow transition-all duration-300", mini ? "absolute right-1 top-0.5 scale-90" : "ml-auto")}>{n}</span>
                )}
              </Link>
            );
          })}
        </nav>

      </div>
    );
  };

  return (
    <>
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/10 bg-ink-950/90 px-4 lg:hidden">
        <div className="origin-left scale-90"><Logo href="/business" tag="Business" /></div>
        <div className="flex items-center gap-2"><ProfileMenu email={email} compact /><button className="btn btn-ghost p-2" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button></div>
      </div>
      <aside
        className="fixed inset-y-0 left-0 z-30 hidden border-r border-white/10 bg-ink-900 transition-[width] duration-300 ease-[cubic-bezier(.2,.7,.2,1)] lg:block"
        style={{ width: "var(--sidebar-w)" }}
      >
        {content(collapsed)}
        {collapsed && <Tip tip={tip} />}
        {/* collapse / expand handle sitting on the sidebar's edge */}
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="group absolute -right-3 top-[1.375rem] z-40 grid size-6 place-items-center rounded-full border border-white/15 bg-ink-900 text-slate-400 shadow-lg shadow-black/30 transition duration-200 hover:scale-110 hover:border-fuchsia-400/60 hover:text-white focus-visible:outline-2 focus-visible:outline-violet-400"
        >
          <ChevronLeft className={cn("size-3.5 transition-transform duration-300", collapsed && "rotate-180")} />
        </button>
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="animate-fade-in absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="animate-slide-in-left absolute inset-y-0 left-0 w-60 border-r border-white/10 bg-ink-900 shadow-2xl">{content(false)}</aside>
        </div>
      )}
    </>
  );
}
