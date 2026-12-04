import { redirect } from "next/navigation";
import { getClientSession } from "@/lib/session";
import { Logo } from "@/components/site/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoutButton } from "@/components/logout-button";
import { LiveUpdates } from "@/components/admin/live-updates";
import { PortalNav } from "./portal-nav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Client portal", robots: { index: false } };

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const client = await getClientSession();
  if (!client) redirect("/business/login?next=/business/portal");
  return (
    <div className="min-h-screen">
      {/* floating pill bar, like the site navbars */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="animate-fade-up mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border border-white/10 bg-ink-900/70 py-2 pl-3 pr-2 shadow-lg shadow-black/20 backdrop-blur-xl sm:pl-4">
          <div className="flex min-w-0 items-center gap-6">
            <Logo href="/business/portal" tag="Business" />
            <PortalNav />
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-slate-400 md:block"><b className="text-white">{client.company || client.name}</b></span>
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
        <PortalNav mobile />
      </header>
      <main className="animate-page-in mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <LiveUpdates endpoint="/api/portal/live" toasts={false} />
        {children}
      </main>
    </div>
  );
}
