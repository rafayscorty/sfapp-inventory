"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "./ui";

/** Header navigation link that marks the current section with aria-current. */
export function NavLink({ href, children, exact = false }: { href: string; children: ReactNode; exact?: boolean }) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
  const inventoryActive = href === "/" && (pathname === "/" || pathname.startsWith("/applications"));
  const current = href === "/" ? inventoryActive : active;
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cx(
        "rounded-md px-2.5 py-1.5 text-sm font-medium whitespace-nowrap",
        current ? "bg-slate-700 text-white" : "text-slate-300 hover:bg-slate-700 hover:text-white",
      )}
    >
      {children}
    </Link>
  );
}
