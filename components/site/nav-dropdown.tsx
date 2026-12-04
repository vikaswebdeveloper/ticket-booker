"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { MenuEntry } from "./business-menu";
import { cn } from "@/lib/utils";

/**
 * Navbar dropdown (business site): opens on hover with a mouse (short delay before closing), on click/tap,
 * or with Enter/Space; Esc or a click outside closes it. Wide entries (5+ items) show a two-column mega menu.
 */
export function NavDropdown({ entry, active, onHover }: { entry: MenuEntry; active: boolean; onHover: (el: HTMLElement) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastPointer = useRef("mouse");
  const pathname = usePathname();
  const id = useId();
  const wide = (entry.items?.length ?? 0) >= 5;

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); root.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onPointerEnter={(e) => { if (e.pointerType === "mouse") { clearTimeout(timer.current); setOpen(true); } }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") timer.current = setTimeout(() => setOpen(false), 180); }}
    >
      <button
        type="button"
        data-active={active}
        aria-expanded={open}
        aria-controls={id}
        onPointerDown={(e) => { lastPointer.current = e.pointerType; }}
        onKeyDown={() => { lastPointer.current = "keyboard"; }}
        onMouseEnter={(e) => onHover(e.currentTarget)}
        onClick={() => setOpen(lastPointer.current === "mouse" && open ? true : !open)}
        className={cn("relative z-10 flex items-center gap-1 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors", active || open ? "text-white" : "text-slate-400 hover:text-white")}
      >
        {entry.label}<ChevronDown className={cn("size-3.5 transition", open && "rotate-180")} />
      </button>

      {open && (
        <div id={id} className={cn("absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3", wide ? "w-[34rem]" : "w-72")}>
          <div className="animate-dropdown origin-top rounded-2xl border border-white/10 bg-ink-800 p-2 shadow-2xl shadow-black/40">
            <ul className={cn("grid gap-1", wide && "grid-cols-2")}>
              {entry.items!.map(({ href, title, desc, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} onClick={() => setOpen(false)} className="group flex items-start gap-3 rounded-xl p-3 transition hover:bg-white/5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-violet-500/20 to-pink-500/20 ring-1 ring-white/10 transition group-hover:from-violet-500/35 group-hover:to-pink-500/35">
                      <Icon className="size-[18px] text-fuchsia-300" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-white">{title}</span>
                      <span className="block text-xs text-slate-400">{desc}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {entry.footer && (
              <Link href={entry.footer.href} onClick={() => setOpen(false)} className="group mt-1 flex items-center justify-between rounded-xl border-t border-white/10 px-3 pb-2 pt-3 text-sm font-medium text-fuchsia-300 hover:text-fuchsia-200">
                {entry.footer.label}<ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
