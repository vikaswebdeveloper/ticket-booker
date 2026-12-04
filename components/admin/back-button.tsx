"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";

/** Where to go when there's no earlier owner page to return to (opened directly / after refresh). */
function parentOf(path: string) {
  if (/^\/business\/admin\/events\/.+/.test(path)) return "/business/admin/events";
  return "/business/admin";
}

/**
 * "← Back" for owner pages. Lives in the admin layout (which stays mounted while moving between
 * owner pages), so it can tell whether there's a previous owner page to go back to.
 */
export function BackButton() {
  const pathname = usePathname();
  const router = useRouter();
  const visited = useRef(0);
  const last = useRef<string | null>(null);

  // count real page changes only (dev mode runs effects twice - that must not count as a visit)
  useEffect(() => {
    if (last.current !== pathname) { visited.current += 1; last.current = pathname; }
  }, [pathname]);

  if (pathname === "/business/admin") return null;

  return (
    <button
      type="button"
      onClick={() => (visited.current > 1 ? router.back() : router.push(parentOf(pathname)))}
      className="group inline-flex items-center gap-1.5 rounded-lg py-1 pr-2 text-sm font-medium text-slate-400 transition hover:text-white"
    >
      <ArrowLeft className="size-4 transition group-hover:-translate-x-1" />
      Back
    </button>
  );
}
