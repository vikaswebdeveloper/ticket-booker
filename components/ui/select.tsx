"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SelectOption = { value: string; label: string; hint?: string };

type Props = {
  options: SelectOption[];
  /** controlled value (use with onChange) */
  value?: string;
  /** uncontrolled starting value */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** form field name - a hidden input carries the value into forms */
  name?: string;
  placeholder?: string;
  className?: string;
  /** "field" = full input look (forms); "inline" = borderless text (inside pills/toolbars) */
  variant?: "field" | "inline";
  ariaLabel?: string;
  disabled?: boolean;
};

/**
 * Styled, accessible dropdown that replaces the browser's native <select> list
 * (which can't be themed). Keyboard: ↑ ↓ Home End Enter Esc and type-to-jump.
 */
export function Select({ options, value, defaultValue, onChange, name, placeholder = "Select…", className, variant = "field", ariaLabel, disabled }: Props) {
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? "");
  const current = value ?? inner;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [up, setUp] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const id = useId();
  const selected = options.find((o) => o.value === current);

  const choose = (v: string) => {
    if (value === undefined) setInner(v);
    onChange?.(v);
    setOpen(false);
  };

  const openList = () => {
    if (disabled) return;
    const i = Math.max(0, options.findIndex((o) => o.value === current));
    setActive(i);
    const r = root.current?.getBoundingClientRect();
    setUp(!!r && window.innerHeight - r.bottom < 280 && r.top > window.innerHeight - r.bottom);
    setOpen(true);
  };

  // close on outside click
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // keep the highlighted option visible
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const onKey = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open && ["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); openList(); return; }
    if (!open) return;
    if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(options.length - 1); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (options[active]) choose(options[active].value); }
    else if (e.key === "Tab") setOpen(false);
    else if (e.key.length === 1) {
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 600 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (i >= 0) setActive(i);
    }
  };

  return (
    <div ref={root} className={cn("relative", variant === "field" && "w-full", className)}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={ariaLabel}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKey}
        className={cn(
          "flex w-full items-center justify-between gap-2 text-left transition outline-none disabled:cursor-not-allowed disabled:opacity-50",
          variant === "field"
            ? cn("input pr-3", open && "border-violet-500/60 ring-4 ring-violet-500/15")
            : "rounded-lg py-1.5 pl-1 pr-1.5 text-sm font-semibold text-white focus-visible:ring-2 focus-visible:ring-violet-500/40",
        )}
      >
        <span className={cn("truncate", !selected && "text-slate-500")}>{selected?.label ?? placeholder}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition duration-200", open && "rotate-180 text-fuchsia-300")} />
      </button>

      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          className={cn(
            "animate-dropdown absolute left-0 z-50 max-h-72 min-w-full overflow-y-auto overscroll-contain rounded-xl border border-white/10 bg-ink-800 p-1.5 shadow-2xl shadow-black/40",
            up ? "bottom-full mb-2 origin-bottom" : "top-full mt-2 origin-top",
            variant === "inline" && "w-max max-w-[min(90vw,26rem)]",
          )}
        >
          {options.map((o, i) => {
            const isSel = o.value === current;
            return (
              <li
                key={o.value}
                id={`${id}-${i}`}
                role="option"
                aria-selected={isSel}
                onPointerEnter={() => setActive(i)}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => choose(o.value)}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                  i === active ? "bg-gradient-to-r from-violet-500/20 to-fuchsia-500/10 text-white" : "text-slate-300",
                  isSel && "font-semibold text-white",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{o.label}</span>
                  {o.hint && <span className="block truncate text-xs font-normal text-slate-500">{o.hint}</span>}
                </span>
                <Check className={cn("size-4 shrink-0 text-fuchsia-300 transition", isSel ? "opacity-100" : "opacity-0")} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
