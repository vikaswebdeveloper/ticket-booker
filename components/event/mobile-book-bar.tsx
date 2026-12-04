"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Ticket } from "lucide-react";
import { cn } from "@/lib/utils";

/** Sticky "Book now" bar on phones; hides while the ticket box is on screen. */
export function MobileBookBar({ label, disabled }: { label: string; disabled?: boolean }) {
  const [show, setShow] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const target = document.getElementById("tickets");
    if (!target) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && window.scrollY > 300), { threshold: 0.05 });
    const onScroll = () => { const r = target.getBoundingClientRect(); setShow(window.scrollY > 300 && (r.top > innerHeight || r.bottom < 0)); };
    io.observe(target);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", onScroll); };
  }, []);
  if (!mounted) return null;
  return createPortal(
    <div className={cn("fixed inset-x-0 bottom-0 z-40 p-3 transition-transform duration-500 lg:hidden", show ? "translate-y-0" : "translate-y-full")}>
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-ink-900/90 p-3 pl-5 shadow-2xl backdrop-blur-xl">
        <div><p className="text-xs text-slate-400">Tickets</p><p className="font-display font-bold text-white">{label}</p></div>
        <a href="#tickets" className={cn("btn btn-primary", disabled && "pointer-events-none opacity-50")}><Ticket className="size-4" />Book now</a>
      </div>
    </div>,
    document.body,
  );
}
