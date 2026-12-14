"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/pharmacist/utils/pricing";

/* Shared dashboard primitives for the warehouse and admin portals. */

export function DashPanel({ title, subtitle, action, children, className, bodyClassName }) {
  return (
    <section className={cn("min-w-0 border bg-card", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-bold text-navy">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

const BUTTON_VARIANTS = {
  primary: "bg-navy text-primary-foreground hover:bg-navy/90",
  teal: "bg-teal text-primary-foreground hover:bg-teal/90",
  outline: "border bg-card text-navy hover:bg-muted",
  ghost: "text-navy hover:bg-muted",
  danger: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
};

export function DashButton({ variant = "primary", size = "md", as, className, ...props }) {
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    size === "sm" ? "h-8 px-2.5 text-xs" : size === "lg" ? "h-12 px-5 text-sm" : "h-10 px-4 text-sm",
    BUTTON_VARIANTS[variant],
    className,
  );
  if (as === "link") return <Link className={classes} {...props} />;
  return <button className={classes} {...props} />;
}

export function DashBadge({ tone = "muted", children, className }) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    blue: "bg-soft-blue text-brand-blue",
    teal: "bg-soft-teal text-accent-foreground",
    warning: "bg-soft-warning text-warning",
    error: "bg-soft-error text-destructive",
    navy: "bg-navy/10 text-navy",
  };
  return (
    <span className={cn("inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

const GENERIC_STATUS = {
  active: ["نشط", "teal"],
  inactive: ["غير نشط", "muted"],
  pending: ["قيد الانتظار", "warning"],
  under_review: ["تحت المراجعة", "blue"],
  accepted: ["مقبول", "teal"],
  rejected: ["مرفوض", "error"],
  preparing: ["قيد التجهيز", "blue"],
  ready: ["جاهز", "teal"],
  completed: ["مكتمل", "teal"],
  cancelled: ["ملغي", "muted"],
  suspended: ["معلّق", "error"],
  approved: ["معتمد", "teal"],
  needs_review: ["يحتاج مراجعة", "warning"],
  scheduled: ["مجدول", "blue"],
  expired: ["منتهي", "muted"],
  in_stock: ["متوفر", "teal"],
  low_stock: ["مخزون منخفض", "warning"],
  out_of_stock: ["غير متوفر", "muted"],
};

export function DashStatus({ status, label, tone }) {
  const [defaultLabel, defaultTone] = GENERIC_STATUS[status] ?? [status ?? "—", "muted"];
  return <DashBadge tone={tone ?? defaultTone}>{label ?? defaultLabel}</DashBadge>;
}

export function DashEmpty({ title, body, action, className }) {
  return (
    <div className={cn("border border-dashed bg-card px-5 py-12 text-center", className)}>
      <h3 className="text-sm font-bold text-navy">{title}</h3>
      {body && <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-muted-foreground">{body}</p>}
      {action && <div className="mt-4 flex justify-center gap-2">{action}</div>}
    </div>
  );
}

export function DashSkeleton({ className }) {
  return <div className={cn("animate-pulse rounded bg-muted", className)} aria-hidden="true" />;
}

export function DashRowsSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-2 p-4" role="status" aria-label="جاري التحميل">
      {Array.from({ length: rows }).map((_, i) => (
        <DashSkeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

export function DashField({ label, hint, error, children, className }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-xs font-bold text-navy">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-[11px] font-semibold text-destructive">
          {error}
        </span>
      ) : hint ? (
        <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>
      ) : null}
    </label>
  );
}

export const dashInput =
  "h-10 w-full rounded border bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-brand-blue disabled:bg-muted disabled:text-muted-foreground";

export function DashInput(props) {
  return <input {...props} className={cn(dashInput, props.className)} />;
}

export function DashTextarea(props) {
  return <textarea {...props} className={cn(dashInput, "h-auto min-h-20 resize-y py-2", props.className)} />;
}

export function DashSelect({ children, ...props }) {
  return (
    <select {...props} className={cn(dashInput, "cursor-pointer", props.className)}>
      {children}
    </select>
  );
}

export function DashCheckbox({ label, ...props }) {
  return (
    <label className="flex items-center gap-2 text-xs font-semibold text-navy">
      <input type="checkbox" {...props} className="size-4 rounded border accent-teal" />
      {label}
    </label>
  );
}

export function SearchInput({ className, ...props }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <DashInput type="search" {...props} className="ps-9" />
    </div>
  );
}

export function DashPageHead({ title, subtitle, breadcrumbs = [], action }) {
  return (
    <div className="mb-5">
      {breadcrumbs.length > 0 && (
        <nav aria-label="مسار التنقل" className="mb-2 flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
          {breadcrumbs.map((b, i) => (
            <span key={`${b.label}-${i}`} className="flex items-center gap-1">
              {i > 0 && <ChevronLeft className="size-3" aria-hidden="true" />}
              {b.href ? (
                <Link href={b.href} className="hover:text-brand-blue">
                  {b.label}
                </Link>
              ) : (
                <span>{b.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-navy md:text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 max-w-3xl text-xs leading-6 text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

export function DashNotice({ tone = "blue", children, className }) {
  const tones = {
    blue: "border-brand-blue/30 bg-soft-blue text-navy",
    warning: "border-warning/30 bg-soft-warning text-warning",
    error: "border-destructive/30 bg-soft-error text-destructive",
    teal: "border-teal/30 bg-soft-teal text-accent-foreground",
  };
  return <div className={cn("flex items-start gap-2 rounded border px-3 py-2 text-xs leading-5", tones[tone], className)}>{children}</div>;
}

export function DashTable({ headers, children, className, minWidth = 640 }) {
  return (
    <div className={cn("w-full min-w-0 max-w-full overflow-x-auto", className)}>
      <table className="w-full text-start text-xs" style={{ minWidth }}>
        <thead className="border-b bg-muted/50 text-muted-foreground">
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col" className="whitespace-nowrap px-3 py-2 text-start font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">{children}</tbody>
      </table>
    </div>
  );
}

export function DashMoney({ value, strong, className }) {
  return <span className={cn("tabular whitespace-nowrap", strong && "font-bold text-navy", className)}>{formatMoney(value)}</span>;
}

export function DashMetric({ label, value, hint, icon: Icon, tone = "navy", href, actionLabel }) {
  const tones = {
    navy: "bg-navy/10 text-navy",
    blue: "bg-soft-blue text-brand-blue",
    teal: "bg-soft-teal text-accent-foreground",
    warning: "bg-soft-warning text-warning",
    error: "bg-soft-error text-destructive",
  };
  const card = (
    <div className="flex min-w-0 items-start gap-3 border bg-card p-4 transition-colors hover:border-brand-blue/40">
      {Icon && (
        <span className={cn("grid size-9 shrink-0 place-items-center rounded", tones[tone])}>
          <Icon className="size-4" />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-muted-foreground">{label}</p>
        <p className="tabular mt-1 text-xl font-bold text-navy">{value}</p>
        {hint && <p className="mt-1 text-[10px] leading-4 text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
  if (!href) return card;
  return (
    <Link href={href} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue" aria-label={actionLabel ?? label}>
      {card}
    </Link>
  );
}

export function DashPagination({ page, pages, total, onPage, labels }) {
  const l = labels ?? { previous: "السابق", next: "التالي", of: "من" };
  if (pages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3 py-2 text-xs">
      <span className="text-muted-foreground">
        {l.of} {total} — {page} / {pages}
      </span>
      <div className="flex gap-1">
        <button
          type="button"
          onClick={() => onPage(page - 1)}
          disabled={page <= 1}
          className="inline-flex h-8 items-center gap-1 rounded border px-2 font-semibold disabled:opacity-40"
        >
          <ChevronRight className="size-3" /> {l.previous}
        </button>
        <button
          type="button"
          onClick={() => onPage(page + 1)}
          disabled={page >= pages}
          className="inline-flex h-8 items-center gap-1 rounded border px-2 font-semibold disabled:opacity-40"
        >
          {l.next} <ChevronLeft className="size-3" />
        </button>
      </div>
    </div>
  );
}

export function DashSectionTitle({ title, subtitle, action }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="text-sm font-bold text-navy">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
