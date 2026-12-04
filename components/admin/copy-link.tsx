"use client";
import { useState } from "react";
import { Check, Link2 } from "lucide-react";

export function CopyLink({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn btn-secondary"
      onClick={async () => { await navigator.clipboard.writeText(window.location.origin + path); setDone(true); setTimeout(() => setDone(false), 1500); }}>
      {done ? <Check className="size-4 text-emerald-400" /> : <Link2 className="size-4" />} {done ? "Copied!" : "Copy link"}
    </button>
  );
}
