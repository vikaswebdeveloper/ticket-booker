import type { Metadata } from "next";
import { headers } from "next/headers";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { site } from "@/lib/site";
import { Spotlight } from "@/components/motion/spotlight";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const space = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });

export const viewport = { themeColor: "#7c3aed" };

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  appleWebApp: { capable: true, title: "Tixora Scanner", statusBarStyle: "black-translucent" },
  twitter: { card: "summary_large_image" },
  openGraph: { type: "website", siteName: "Tixora" },
  title: { default: `${site.name} - ${site.tagline}`, template: `%s · ${site.name}` },
  description: "Discover concerts, conferences, workshops and more. Book in seconds and get your QR ticket instantly.",
};

// Runs before paint so the page never flashes the wrong theme.
const themeScript = `try{var d=document.documentElement,t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}d.dataset.theme=t;if(localStorage.getItem('sidebar')==='collapsed')d.dataset.sidebar='collapsed'}catch(e){document.documentElement.dataset.theme='dark'}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en" data-theme="dark" className={`${jakarta.variable} ${space.variable}`} suppressHydrationWarning>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      {/* suppressHydrationWarning: browser extensions (Grammarly, ColorZilla, password managers…) add attributes to <body> before React loads */}
      <body className="min-h-screen font-sans" suppressHydrationWarning>
        <div className="scroll-progress fixed inset-x-0 top-0 z-[60] h-0.5 bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500" />
        {children}
        <Spotlight />
      </body>
    </html>
  );
}
