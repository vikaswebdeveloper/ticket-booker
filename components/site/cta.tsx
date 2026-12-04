"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";

/**
 * Business footer call-to-action band. Hidden where it would only point back to the same page
 * (contact, login); "See pricing" is hidden on the pricing page.
 */
export function CTA() {
  const pathname = usePathname();
  if (pathname === "/business/contact" || pathname === "/business/login") return null;
  return (
    <section className="container-x pb-16 pt-8">
      <Reveal variant="scale">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-700/40 via-fuchsia-700/30 to-pink-600/30 px-6 py-14 sm:px-14">
          <div className="bg-grid absolute inset-0 opacity-60" />
          <div className="glow -left-20 -top-20 size-72 bg-fuchsia-500" />
          <div className="glow -bottom-24 -right-10 size-72 bg-cyan-500" />
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div>
              <h2 className="h2 max-w-2xl">Ready to sell out your next event?</h2>
              <p className="mt-3 max-w-xl text-lg text-slate-300">Send us your event details today - your ticketing page can be live within hours.</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-3">
              <Link href="/business/contact" className="btn btn-primary group px-7 py-3 text-base">Launch your event <ArrowRight className="size-4 group-hover:animate-bounce-x" /></Link>
              {pathname !== "/business/pricing" && <Link href="/business/pricing" className="btn btn-secondary px-7 py-3 text-base">See pricing</Link>}
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
