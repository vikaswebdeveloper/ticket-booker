import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

/** Sign-in page (business navbar and footer come from the marketing layout). */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const s = await getSession();
  if (s) redirect(s.role === "scanner" ? "/business/scan" : s.role === "client" ? "/business/portal" : "/business/admin");
  const { next } = await searchParams;
  return (
    <div className="relative overflow-hidden px-4 pb-24 pt-32 sm:pt-36">
      <div className="bg-grid absolute inset-0" />
      <div className="glow -top-20 left-1/3 size-96 bg-violet-600" />
      <div className="glow bottom-0 right-1/4 size-80 bg-pink-600" />
      <div className="animate-fade-up relative mx-auto w-full max-w-md">
        <div className="card bg-ink-900/70 p-8">
          <h1 className="font-display text-2xl font-bold text-white">Sign in</h1>
          <p className="mb-6 mt-1 text-sm text-slate-400">Owners, clients and scanner staff sign in here with the login ID given to them.</p>
          <LoginForm next={next} />
        </div>
      </div>
    </div>
  );
}
