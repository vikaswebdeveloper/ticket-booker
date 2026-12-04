import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="font-display text-8xl font-bold gradient-text">404</p>
        <h1 className="mt-4 font-display text-2xl font-bold text-white">Page not found</h1>
        <p className="mt-2 text-slate-400">The page or event you&apos;re looking for doesn&apos;t exist.</p>
        <Link href="/" className="btn btn-primary mt-8">Go home</Link>
      </div>
    </div>
  );
}
