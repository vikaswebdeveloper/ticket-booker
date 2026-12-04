"use client";
import { Printer } from "lucide-react";

/** Opens the browser's print dialog (choose "Save as PDF" to download). */
export function PrintButton({ label = "Print / Save PDF" }: { label?: string }) {
  return (
    <button onClick={() => window.print()} className="btn btn-secondary"><Printer className="size-4" /> {label}</button>
  );
}
