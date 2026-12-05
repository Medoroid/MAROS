"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { STATUS_LABEL, STATUS_TONE } from "@/lib/pharmacist/utils/order-status";
import { formatMoney } from "@/lib/pharmacist/utils/pricing";

/* Dense, flat B2B primitives — no decorative gradients, no large radii. */

export function PhPanel({ title, subtitle, action, children, className }) {
  return (
    <section className={cn("border bg-card", className)}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div>
            {title && <h2 className="text-sm font-bold text-navy">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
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

export function PhButton({ variant = "primary", size = "md", as, className, ...props }) {
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
    size === "sm" ? "h-8 px-2.5 text-xs" : size === "lg" ? "h-12 px-5 text-sm" : "h-10 px-4 text-sm",
    BUTTON_VARIANTS[variant],
    className,
  );
  if (as === "link") return <Link className={classes} {...props} />;
  return <button className={classes} {...props} />;
}

export function PhBadge({ tone = "muted", children, className }) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    blue: "bg-soft-blue text-brand-blue",
    teal: "bg-soft-teal text-accent-foreground",
    warning: "bg-soft-warning text-warning",
    error: "bg-soft-error text-destructive",
  };
  return (
    <span className={cn("inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

export function PhStatusBadge({ status }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold",
        STATUS_TONE[status] ?? "bg-muted text-muted-foreground",
      )}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

const STOCK = {
  in_stock: ["متوفر", "teal"],
  low_stock: ["كمية محدودة", "warning"],
  out_of_stock: ["غير متوفر", "muted"],
};

export function PhStockBadge({ availability }) {
  const [label, tone] = STOCK[availability] ?? STOCK.out_of_stock;
  return <PhBadge tone={tone}>{label}</PhBadge>;
}

export function PhEmpty({ title, body, action, className }) {
  return (
    <div className={cn("border border-dashed bg-card px-5 py-12 text-center", className)}>
      <h3 className="text-sm font-bold text-navy">{title}</h3>
      {body && <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-muted-foreground">{body}</p>}
      {action && <div className="mt-4 flex justify-center gap-2">{action}</div>}
    </div>
  );
}

export function PhSkeleton({ className }) {
  return <div className={cn("animate-pulse rounded bg-muted", className)} />;
}

export function PhRowsSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-2 p-4" role="status" aria-label="جاري التحميل">
      {Array.from({ length: rows }).map((_, i) => (
        <PhSkeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

export function PhField({ label, hint, error, children, className }) {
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

export const phInput =
  "h-10 w-full rounded border bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-within:border-brand-blue";

export function PhInput(props) {
  return <input {...props} className={cn(phInput, props.className)} />;
}

export function PhTextarea(props) {
  return (
    <textarea
      {...props}
      className={cn(phInput, "h-auto min-h-20 resize-y py-2", props.className)}
    />
  );
}

export function PhSelect({ children, ...props }) {
  return (
    <select {...props} className={cn(phInput, "cursor-pointer", props.className)}>
      {children}
    </select>
  );
}

export function PhPageHead({ title, subtitle, breadcrumbs = [], action }) {
  return (
    <div className="mb-5">
      {breadcrumbs.length > 0 && (
        <nav aria-label="مسار التنقل" className="mb-2 flex items-center gap-1 text-[11px] text-muted-foreground">
          {breadcrumbs.map((b, i) => (
            <span key={b.label} className="flex items-center gap-1">
              {i > 0 && <span>/</span>}
              {b.href ? <Link href={b.href} className="hover:text-brand-blue">{b.label}</Link> : <span>{b.label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-navy md:text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

export function PhNotice({ tone = "blue", children, className }) {
  const tones = {
    blue: "border-brand-blue/30 bg-soft-blue text-navy",
    warning: "border-warning/30 bg-soft-warning text-warning",
    error: "border-destructive/30 bg-soft-error text-destructive",
    teal: "border-teal/30 bg-soft-teal text-accent-foreground",
  };
  return (
    <div className={cn("flex items-start gap-2 rounded border px-3 py-2 text-xs leading-5", tones[tone], className)}>
      {children}
    </div>
  );
}

export function PhTable({ headers, children, className }) {
  return (
    <div className={cn("w-full min-w-0 max-w-full overflow-x-auto", className)}>
      <table className="w-full min-w-[640px] text-start text-xs">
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

export function PhMoney({ value, strong }) {
  return <span className={cn("tabular whitespace-nowrap", strong && "font-bold text-navy")}>{formatMoney(value)}</span>;
}
