"use client";
import Link from "next/link";

// Generic error screen - never shows internal error details to visitors.
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="font-display text-6xl font-bold gradient-text">Oops</p>
        <h1 className="mt-4 font-display text-2xl font-bold text-white">Something went wrong</h1>
        <p className="mt-2 text-slate-400">Please try again. If it keeps happening, contact support.</p>
        <div className="mt-8 flex justify-center gap-3">
          <button onClick={reset} className="btn btn-primary">Try again</button>
          <Link href="/" className="btn btn-secondary">Go home</Link>
        </div>
      </div>
    </div>
  );
}
