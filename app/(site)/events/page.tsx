import type { Metadata } from "next";
import { EventsListing, type Search } from "./listing";

export const metadata: Metadata = { title: "Events" };
export const dynamic = "force-dynamic";

export default async function EventsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return <EventsListing raw={await searchParams} />;
}
