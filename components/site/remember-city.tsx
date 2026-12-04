"use client";
import { useEffect } from "react";
import { CITY_CHANGED, readCity, rememberCity } from "@/lib/cities";

/** Opening a city page (/events/<city>) makes it the visitor's city, like a city switch. */
export function RememberCity({ city }: { city: string }) {
  useEffect(() => {
    if (readCity() === city) return;
    rememberCity(city);
    window.dispatchEvent(new CustomEvent(CITY_CHANGED, { detail: city }));
  }, [city]);
  return null;
}
