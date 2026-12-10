import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { STATUS_LABELS, type LifecycleStatusValue } from "@/lib/labels";

export function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "danger" | "ghost";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-blue-700 text-white hover:bg-blue-800 disabled:bg-blue-300",
  secondary: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:text-slate-400",
  danger: "bg-red-700 text-white hover:bg-red-800 disabled:bg-red-300",
  ghost: "text-blue-700 hover:bg-blue-50 hover:underline disabled:text-slate-400",
};
const BASE =
  "inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed whitespace-nowrap";

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" {...props} className={cx(BASE, VARIANTS[variant], className)} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={cx(BASE, VARIANTS[variant], className)} />;
}

const STATUS_STYLES: Record<LifecycleStatusValue, { cls: string; dot: string }> = {
  ACTIVE: { cls: "bg-emerald-50 text-emerald-800 ring-emerald-600/30", dot: "bg-emerald-600" },
  UNDER_REVIEW: { cls: "bg-amber-50 text-amber-900 ring-amber-600/40", dot: "bg-amber-500" },
  RETIRED: { cls: "bg-slate-100 text-slate-700 ring-slate-500/30", dot: "bg-slate-500" },
};

/** Lifecycle status pill: always shows a text label, never color alone. */
export function StatusBadge({ status }: { status: LifecycleStatusValue }) {
  const s = STATUS_STYLES[status];
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap", s.cls)}>
      <span aria-hidden className={cx("h-1.5 w-1.5 rounded-full", s.dot)} />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function Tag({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "blue" | "red" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700 ring-slate-300",
    blue: "bg-blue-50 text-blue-800 ring-blue-300",
    red: "bg-red-50 text-red-800 ring-red-300",
  };
  return (
    <span className={cx("inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap", tones[tone])}>
      {children}
    </span>
  );
}

type AlertTone = "info" | "success" | "warning" | "error";
const ALERT: Record<AlertTone, string> = {
  info: "border-blue-200 bg-blue-50 text-blue-900",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warning: "border-amber-300 bg-amber-50 text-amber-950",
  error: "border-red-200 bg-red-50 text-red-900",
};

export function Alert({
  tone = "info",
  title,
  children,
  role,
  className,
}: {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  role?: "alert" | "status";
  className?: string;
}) {
  return (
    <div role={role} className={cx("rounded-md border px-4 py-3 text-sm", ALERT[tone], className)}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={cx(title ? "mt-1" : undefined)}>{children}</div>}
    </div>
  );
}

export function Card({ children, className, ...props }: ComponentProps<"section">) {
  return (
    <section {...props} className={cx("rounded-lg border border-slate-200 bg-white shadow-sm", className)}>
      {children}
    </section>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  breadcrumb,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumb?: ReactNode;
}) {
  return (
    <div className="mb-6">
      {breadcrumb && <div className="mb-2 text-sm">{breadcrumb}</div>}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description && <div className="mt-1 text-sm text-slate-600">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      {children && <div className="mx-auto mt-2 max-w-md text-sm text-slate-600">{children}</div>}
      {action && <div className="mt-5 flex justify-center gap-2">{action}</div>}
    </div>
  );
}

export function AccessDenied({ message }: { message?: string }) {
  return (
    <div className="mx-auto max-w-lg py-12">
      <Alert tone="warning" role="alert" title="You don’t have access to this page">
        <p>{message ?? "Your role does not allow this action. Ask an inventory admin if you need access."}</p>
        <p className="mt-3">
          <Link href="/" className="font-medium underline">
            Back to the inventory
          </Link>
        </p>
      </Alert>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cx("animate-pulse rounded bg-slate-200", className)} />;
}

export function LoadingBlock({ label = "Loading…", rows = 5 }: { label?: string; rows?: number }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}
