"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** In-page navigation for the event page (stays in place - does not float while scrolling). */
export function SectionNav({ items }: { items: [string, string][] }) {
  const [active, setActive] = useState<string | null>(null);
  const [pill, setPill] = useState({ left: 0, width: 0, show: false });
  const bar = useRef<HTMLElement>(null);

  const moveTo = (el: HTMLElement | null) =>
    el ? setPill({ left: el.offsetLeft, width: el.offsetWidth, show: true }) : setPill((p) => ({ ...p, show: false }));

  useEffect(() => {
    moveTo(active ? bar.current?.querySelector<HTMLElement>(`a[data-id="${active}"]`) ?? null : null);
  }, [active]);

  return (
    <nav
      ref={bar}
      aria-label="Event sections"
      onMouseLeave={() => moveTo(active ? bar.current?.querySelector<HTMLElement>(`a[data-id="${active}"]`) ?? null : null)}
      className="relative -mx-1 mt-10 flex gap-1 overflow-x-auto rounded-full border border-white/10 bg-white/[0.03] p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1.5 rounded-full bg-gradient-to-r from-violet-500/25 to-fuchsia-500/25 ring-1 ring-fuchsia-400/30 transition-all duration-300 ease-[cubic-bezier(.2,.7,.2,1)]",
          pill.show ? "opacity-100" : "opacity-0",
        )}
        style={{ left: pill.left, width: pill.width }}
      />
      {items.map(([id, label]) => (
        <a
          key={id}
          href={`#${id}`}
          data-id={id}
          onMouseEnter={(e) => moveTo(e.currentTarget)}
          onClick={() => setActive(id)}
          className={cn("relative z-10 shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors", active === id ? "text-white" : "text-slate-400 hover:text-white")}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
