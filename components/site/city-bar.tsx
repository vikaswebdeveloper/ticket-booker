"use client";
import { MapPin } from "lucide-react";
import { openCityPicker } from "@/lib/cities";

/** Home: "Showing events near <city> · Change city" (opens the city picker). */
export function CityBar({ city }: { city: string }) {
  if (!city) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-400">
      <MapPin className="size-4 text-fuchsia-300" />Showing events near <b className="font-semibold text-white">{city}</b>
      <span aria-hidden>·</span>
      <button type="button" onClick={openCityPicker} className="font-medium text-fuchsia-300 hover:text-fuchsia-200">Change city</button>
    </p>
  );
}
