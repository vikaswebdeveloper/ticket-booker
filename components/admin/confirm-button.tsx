"use client";
import { useTransition } from "react";
import { Loader2 } from "lucide-react";

export function ConfirmButton({ action, message, className, children }: { action: () => Promise<void>; message: string; className?: string; children: React.ReactNode }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" className={className} disabled={pending}
      onClick={() => { if (confirm(message)) start(() => action()); }}>
      {pending && <Loader2 className="size-4 animate-spin" />}{children}
    </button>
  );
}
