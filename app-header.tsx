import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { hasRole } from "@/lib/auth/roles";
import { ROLE_LABELS } from "@/lib/labels";
import { NavLink } from "./nav-link";
import { SignOutButton } from "./sign-out-button";

export function AppHeader() {
  return (
    <header className="bg-slate-800 text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-base font-semibold tracking-tight">
          <span aria-hidden className="grid h-7 w-7 place-items-center rounded bg-blue-600 text-sm font-bold">
            AI
          </span>
          Application Inventory
        </Link>
        <Suspense fallback={<div className="h-8 flex-1" aria-hidden />}>
          <RoleNav />
        </Suspense>
      </div>
    </header>
  );
}

async function RoleNav() {
  const user = await getCurrentUser();
  if (!user) return <div className="flex-1" />;
  const isAdmin = hasRole(user.role, "ADMIN");
  return (
    <>
      <nav aria-label="Main" className="flex flex-1 flex-wrap items-center gap-1">
        <NavLink href="/">Inventory</NavLink>
        {isAdmin && (
          <>
            <NavLink href="/admin/departments">Departments</NavLink>
            <NavLink href="/admin/categories">Categories</NavLink>
            <NavLink href="/admin/archived">Archived</NavLink>
          </>
        )}
      </nav>
      <div className="flex items-center gap-3 text-sm">
        <span className="text-slate-300">
          <span className="sr-only">Signed in as </span>
          <span className="font-medium text-white">{user.name ?? user.email}</span>{" "}
          <span className="rounded bg-slate-700 px-1.5 py-0.5 text-xs text-slate-200">{ROLE_LABELS[user.role]}</span>
        </span>
        <SignOutButton />
      </div>
    </>
  );
}
