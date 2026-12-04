import Link from "next/link";
import { Ticket } from "lucide-react";
import { site } from "@/lib/site";

/** Logo: gradient ticket square + name. `tag` (e.g. "Business") is shown as a small label under the name. */
export function Logo({ href = "/", tag }: { href?: string; tag?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-2.5" aria-label={tag ? `${site.name} ${tag}` : site.name}>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 shadow-lg shadow-fuchsia-900/40 transition duration-500 group-hover:rotate-[14deg] group-hover:scale-110">
        <Ticket className="size-5 text-snow" strokeWidth={2.4} />
      </span>
      <span className="flex flex-col">
        <span className="font-display text-xl font-bold leading-none tracking-tight text-white">{site.name}</span>
        {tag && <span className="mt-1 text-[11px] font-semibold uppercase leading-none tracking-[0.2em] text-fuchsia-300">{tag}</span>}
      </span>
    </Link>
  );
}
