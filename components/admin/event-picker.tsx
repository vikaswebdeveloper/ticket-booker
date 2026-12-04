"use client";
import { Select } from "@/components/ui/select";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { CalendarDays, Loader2 } from "lucide-react";

/** Dropdown that switches the ?event= filter of the current admin page. */
export function EventPicker({ events, value, allowAll = false, label = "Event" }: { events: { id: string; title: string; when: string }[]; value: string; allowAll?: boolean; label?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] py-1 pl-3 pr-1.5">
      {pending ? <Loader2 className="size-4 animate-spin text-fuchsia-300" /> : <CalendarDays className="size-4 text-fuchsia-300" />}
      <span className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</span>
      <Select
        variant="inline"
        ariaLabel={label}
        value={value}
        onChange={(v) => {
          const p = new URLSearchParams(params.toString());
          if (v) p.set("event", v); else p.delete("event");
          p.delete("q"); p.delete("filter");
          start(() => router.push(`${pathname}?${p.toString()}`));
        }}
        className="max-w-[min(70vw,22rem)]"
        options={[...(allowAll ? [{ value: "", label: "All events" }] : []), ...events.map((e) => ({ value: e.id, label: e.title, hint: e.when }))]}
      />
    </div>
  );
}
