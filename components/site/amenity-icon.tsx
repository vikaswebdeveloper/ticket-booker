import {
  Accessibility, Armchair, BatteryCharging, Baby, Camera, Car, Dog, Shirt, ShieldCheck, ShoppingBag, Snowflake,
  Stethoscope, Toilet, UtensilsCrossed, Wifi, Wine, Sparkles,
} from "lucide-react";

const map: Record<string, React.ElementType> = {
  parking: Car, food: UtensilsCrossed, bar: Wine, wheelchair: Accessibility, wifi: Wifi, restrooms: Toilet,
  cloakroom: Shirt, firstaid: Stethoscope, seating: Armchair, ac: Snowflake, kids: Baby, pets: Dog,
  charging: BatteryCharging, merch: ShoppingBag, photobooth: Camera, security: ShieldCheck,
};

export function AmenityIcon({ k, className }: { k: string; className?: string }) {
  const Icon = map[k] ?? Sparkles;
  return <Icon className={className} />;
}
