"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Globe, LogOut, UserCog, Users } from "lucide-react";
import { logout } from "@/app/business/(marketing)/login/actions";
import { ThemeToggle } from "@/components/theme-toggle";
import { clearOfflineData } from "@/lib/offline-scan";
import { cn } from "@/lib/utils";

/** Owner profile button (top right of the dashboard) with account settings: clients, staff, theme, website, log out. */
export function ProfileMenu({ email, compact = false }: { email?: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastPointer = useRef("mouse");
  // desktop: opens on hover (short delay before closing so the pointer can move into the menu); click/tap still toggles
  const hoverOpen = (e: React.PointerEvent) => { if (e.pointerType === "mouse") { clearTimeout(closeTimer.current); setOpen(true); } };
  const hoverClose = (e: React.PointerEvent) => { if (e.pointerType === "mouse") closeTimer.current = setTimeout(() => setOpen(false), 200); };

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const item = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white";
  return (
    <div ref={root} className="relative" onPointerEnter={hoverOpen} onPointerLeave={hoverClose}>
      <button type="button" onPointerDown={(e) => { lastPointer.current = e.pointerType; }} onKeyDown={() => { lastPointer.current = "keyboard"; }} onClick={() => setOpen(lastPointer.current === "mouse" && open ? true : !open)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"
        className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 p-1 pr-2 transition hover:border-white/25">
        <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 text-sm font-bold text-snow">O</span>
        {!compact && <span className="text-sm font-medium text-white">Owner</span>}
        <ChevronDown className={cn("size-4 text-slate-400 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div role="menu" className="animate-dropdown absolute right-0 top-full z-50 mt-2 w-64 origin-top-right before:absolute before:-top-2 before:inset-x-0 before:h-2 rounded-2xl border border-white/10 bg-ink-800 p-2 shadow-2xl shadow-black/40">
          <div className="flex items-center gap-3 border-b border-white/10 px-3 pb-3 pt-2">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-pink-500 font-bold text-snow">O</span>
            <div className="min-w-0">
              <p className="font-semibold text-white">Owner</p>
              {email && <p className="truncate text-xs text-slate-400">{email}</p>}
            </div>
          </div>
          <div className="py-2">
            <Link role="menuitem" href="/business/admin/clients" className={item}><Users className="size-4" />Clients</Link>
            <Link role="menuitem" href="/business/admin/staff" className={item}><UserCog className="size-4" />Scanner staff</Link>
            <div className="flex items-center justify-between rounded-lg px-3 py-1.5 text-sm text-slate-300">
              <span>Theme</span><ThemeToggle />
            </div>
            <Link role="menuitem" href="/" className={item}><Globe className="size-4" />View website</Link>
          </div>
          <form action={logout} onSubmit={() => clearOfflineData()} className="border-t border-white/10 pt-2">
            <button role="menuitem" className={cn(item, "hover:bg-red-500/10 hover:text-red-300")}><LogOut className="size-4" />Log out</button>
          </form>
        </div>
      )}
    </div>
  );
}
