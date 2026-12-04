import Image from "next/image";

/** Hosts whose images we resize/convert through Next's image optimizer. Everything else is shown as-is (lazy-loaded). */
const OPTIMIZE = [/^\/uploads\/[a-f0-9]{32}\.webp$/, /^https:\/\/images\.unsplash\.com\//];
export const canOptimize = (src: string) => OPTIMIZE.some((r) => r.test(src));

/**
 * Responsive image that fills its (relative) parent.
 * `sizes` tells the browser how wide it will be on screen so phones download small versions.
 */
export function SmartImage({ src, alt, sizes, className = "", priority = false }: { src: string; alt: string; sizes: string; className?: string; priority?: boolean }) {
  if (canOptimize(src)) {
    return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} quality={70} className={`object-cover ${className}`} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" className={`absolute inset-0 h-full w-full object-cover ${className}`} />;
}
