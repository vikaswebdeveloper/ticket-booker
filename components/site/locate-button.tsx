"use client";
import { useState } from "react";
import { Loader2, LocateFixed } from "lucide-react";
import { nearestCity } from "@/lib/cities";
import { cn } from "@/lib/utils";

/**
 * "Use my location": asks the browser for the position (permission prompt, HTTPS only), picks the
 * nearest city that has events and hands it back. The position never leaves the device.
 */
export function LocateButton({ cities, onCity, className }: { cities: string[]; onCity: (city: string) => void; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const locate = () => {
    setNote("");
    if (!("geolocation" in navigator) || !window.isSecureContext) { setNote("Location needs a secure (https) connection. Pick a city instead."); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        const city = nearestCity(pos.coords.latitude, pos.coords.longitude, cities);
        if (city) onCity(city);
        else setNote("No events near you yet. Showing all cities.");
      },
      (err) => {
        setBusy(false);
        setNote(err.code === err.PERMISSION_DENIED ? "Location is blocked in your browser. Pick a city instead." : "Couldn't get your location. Pick a city instead.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  };

  return (
    <div className={className}>
      <button type="button" onClick={locate} disabled={busy}
        className={cn("flex items-center gap-1.5 text-sm font-medium text-fuchsia-300 transition hover:text-fuchsia-200 disabled:opacity-60")}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <LocateFixed className="size-4" />}Use my location
      </button>
      {note && <p className="mt-1.5 text-xs text-slate-400" role="status">{note}</p>}
    </div>
  );
}
