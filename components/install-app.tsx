"use client";
import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

/** "Install app" for the scanner: native prompt on Android/desktop Chrome/Edge, instructions on iPhone/iPad. */
export function InstallApp() {
  const [deferred, setDeferred] = useState<BIPEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone);
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as BIPEvent); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (installed || (!deferred && !ios)) return null;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={async () => { if (deferred) { await deferred.prompt(); await deferred.userChoice; setDeferred(null); } else setHelp(true); }}
        className="btn btn-secondary btn-sm py-2"
      >
        <Download className="size-4" />Install app
      </button>
      {help && (
        <div className="animate-pop absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-white/10 bg-ink-800 p-4 text-sm shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <p className="flex items-center gap-2 font-semibold text-white"><Smartphone className="size-4 text-fuchsia-300" />Add to Home Screen</p>
            <button type="button" onClick={() => setHelp(false)} aria-label="Close" className="text-slate-500 hover:text-white"><X className="size-4" /></button>
          </div>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-300">
            <li>Tap <Share className="inline size-4" /> <b>Share</b> in Safari&apos;s toolbar.</li>
            <li>Choose <b>Add to Home Screen</b>.</li>
            <li>Tap <b>Add</b>. The scanner opens like an app and works offline.</li>
          </ol>
        </div>
      )}
    </div>
  );
}
