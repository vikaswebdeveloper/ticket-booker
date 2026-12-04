"use client";
import { LogOut } from "lucide-react";
import { logout } from "@/app/business/(marketing)/login/actions";
import { clearOfflineData } from "@/lib/offline-scan";

/** Logs out and wipes the offline ticket lists stored on this device. */
export function LogoutButton() {
  return (
    <form action={logout} onSubmit={() => clearOfflineData()}>
      <button className="btn btn-ghost btn-sm rounded-full py-2"><LogOut className="size-4" /><span className="hidden sm:inline">Log out</span></button>
    </form>
  );
}
