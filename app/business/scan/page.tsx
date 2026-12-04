import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ScanLine } from "lucide-react";
import { db } from "@/lib/db";
import { getScanAccess } from "@/lib/session";
import { LogoutButton } from "@/components/logout-button";
import { Logo } from "@/components/site/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Scanner } from "@/components/scanner";
import { InstallApp } from "@/components/install-app";

export const metadata: Metadata = { title: "Ticket scanner", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function StaffScanPage() {
  const access = await getScanAccess();
  if (!access) redirect("/business/login?next=/business/scan");

  const events = await db.event.findMany({
    where: {
      startDate: { gte: new Date(Date.now() - 3 * 24 * 3600 * 1000) },
      status: { not: "CANCELLED" },
      ...(access.eventIds !== "all" && { id: { in: access.eventIds } }),
    },
    orderBy: { startDate: "asc" },
    select: { id: true, title: true },
  });

  return (
    <div className="min-h-screen">
      {/* floating pill bar, like the site navbars */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="animate-fade-up mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border border-white/10 bg-ink-900/70 py-2 pl-3 pr-2 shadow-lg shadow-black/20 backdrop-blur-xl sm:pl-4">
          <Logo href="/business/scan" tag="Business" />
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-slate-400 sm:block">Signed in as <b className="text-white">{access.name}</b></span>
            <InstallApp />
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="animate-page-in mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <h1 className="flex items-center gap-2 font-display text-2xl font-bold text-white sm:text-3xl"><ScanLine className="size-7 text-fuchsia-300" />Check-in scanner</h1>
          <p className="mt-1 text-slate-400">
            {access.eventIds === "all" ? "You can check in guests for any event." : `You can check in guests for ${events.length} assigned event${events.length === 1 ? "" : "s"}.`}
          </p>
        </div>
        {access.eventIds !== "all" && events.length === 0 ? (
          <div className="card p-10 text-center text-slate-400">No upcoming events are assigned to you yet. Ask the event owner to assign one.</div>
        ) : (
          <Scanner events={events} defaultEvent={events.length === 1 ? events[0].id : undefined} lockToList={access.eventIds !== "all"} />
        )}
      </main>
    </div>
  );
}
