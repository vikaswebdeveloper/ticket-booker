"use client";
import { useEffect } from "react";
import { SOURCE_KEY, cleanSource, sourceFromReferrer } from "@/lib/sources";

/** Remembers where this visit came from (first page of the visit): ?ref= / utm_source, else the referring site. */
export function SourceTracker() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(SOURCE_KEY) !== null) return;
      const p = new URLSearchParams(location.search);
      const s = cleanSource(p.get("ref") ?? p.get("utm_source")) ?? sourceFromReferrer(document.referrer, location.hostname) ?? "";
      sessionStorage.setItem(SOURCE_KEY, s);
    } catch {}
  }, []);
  return null;
}
