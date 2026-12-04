import type { MetadataRoute } from "next";

/** Makes the ticket scanner installable as an app on phones (Add to Home Screen). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/business/scan",
    name: "Tixora Scanner",
    short_name: "Scanner",
    description: "Scan QR tickets at the gate - works offline.",
    start_url: "/business/scan",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#07060d",
    theme_color: "#7c3aed",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
