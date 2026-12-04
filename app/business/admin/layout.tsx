import { Sidebar } from "@/components/admin/sidebar";
import { BackButton } from "@/components/admin/back-button";
import { LiveUpdates } from "@/components/admin/live-updates";
import { ProfileMenu } from "@/components/admin/profile-menu";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getOwner } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await getOwner())) redirect("/business/login");
  const [unread, pendingCancels, openErrors] = await Promise.all([
    db.contactMessage.count({ where: { read: false } }),
    db.cancelRequest.count({ where: { status: "PENDING" } }),
    db.errorLog.count({ where: { resolved: false } }),
  ]);
  return (
    <div className="min-h-screen">
      <Sidebar unread={unread} pendingCancels={pendingCancels} openErrors={openErrors} email={process.env.ADMIN_EMAIL} />
      <main className="transition-[padding] duration-300 ease-[cubic-bezier(.2,.7,.2,1)] lg:pl-[var(--sidebar-w)]">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* top bar: back on the left, owner profile on the right (desktop; phones have it in the top bar) */}
          <div className="mb-3 flex min-h-10 items-center justify-between gap-3">
            <BackButton />
            <div className="ml-auto hidden lg:block"><ProfileMenu email={process.env.ADMIN_EMAIL} /></div>
          </div>
          <LiveUpdates />
          {children}
        </div>
      </main>
    </div>
  );
}
