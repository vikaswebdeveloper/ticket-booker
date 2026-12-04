import type { Metadata } from "next";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: { default: "Tixora for Business - ticketing & QR check-in for organizers", template: "%s · Tixora for Business" },
  description: "Launch a beautiful ticketing page, deliver QR tickets to every guest and check them in in under a second.",
};

/** Organizer-facing site: its own navbar and footer, separate from the customer booking site. */
export default async function BusinessLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Navbar role={session?.role ?? null} variant="business" />
      <main className="flex-1">{children}</main>
      <Footer variant="business" />
    </div>
  );
}
