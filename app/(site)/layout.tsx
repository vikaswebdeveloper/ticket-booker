import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { CityPicker, type CityCount } from "@/components/site/city-picker";
import { citiesWithEvents } from "@/lib/public-cache";
import { SourceTracker } from "@/components/site/source-tracker";

/** Customer site: only for people who find and book events (no account buttons). */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // cities that have upcoming events, busiest first (for the compulsory city picker)
  const cities: CityCount[] = await citiesWithEvents();
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <Navbar variant="customer" />
      <main className="flex-1">{children}</main>
      <Footer variant="customer" />
      <CityPicker cities={cities} />
      <SourceTracker />
    </div>
  );
}
