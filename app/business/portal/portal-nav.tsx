"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [["/business/portal", "Overview"], ["/business/portal/event", "Event details"], ["/business/portal/attendees", "Attendees"]];

/** Portal tabs: inside the floating bar from `sm` up; on phones a swipeable row of pills under the bar (`mobile`). */
export function PortalNav({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const event = useSearchParams().get("event");
  const q = event ? `?event=${encodeURIComponent(event)}` : "";
  return (
    <nav aria-label="Portal sections"
      className={mobile
        ? "-mx-3 mt-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none] sm:hidden [&::-webkit-scrollbar]:hidden"
        : "hidden items-center gap-1 sm:flex"}>
      {TABS.map(([href, label]) => (
        <Link key={href} href={href + q} aria-current={pathname === href ? "page" : undefined}
          className={cn("shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition",
            mobile && "border border-white/10 bg-ink-900/70 backdrop-blur-xl",
            pathname === href ? "bg-white/10 text-white" : "text-slate-400 hover:text-white")}>{label}</Link>
      ))}
    </nav>
  );
}
