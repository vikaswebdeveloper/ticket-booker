"use client";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Select, type SelectOption } from "@/components/ui/select";

/** Reports period + event filter: every change applies immediately (no Apply button). */
export function ReportFilters({ from, to, eventId, events }: { from: string; to: string; eventId: string; events: SelectOption[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const go = (next: { from?: string; to?: string; event?: string }) => {
    const v = { from, to, event: eventId, ...next };
    const qs = new URLSearchParams({ from: v.from, to: v.to, ...(v.event && { event: v.event }) });
    start(() => router.push(`${pathname}?${qs}`, { scroll: false }));
  };
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_2fr] sm:items-end">
      <div><label className="label" htmlFor="rep-from">From</label><input id="rep-from" type="date" value={from} max={to || undefined} onChange={(e) => go({ from: e.target.value })} className="input" /></div>
      <div><label className="label" htmlFor="rep-to">To</label><input id="rep-to" type="date" value={to} min={from || undefined} onChange={(e) => go({ to: e.target.value })} className="input" /></div>
      <div>
        <p className="label flex items-center gap-2">Event{pending && <Loader2 className="size-3.5 animate-spin text-slate-400" />}</p>
        <Select value={eventId} onChange={(v) => go({ event: v })} ariaLabel="Event" options={[{ value: "", label: "All events" }, ...events]} />
      </div>
    </div>
  );
}
