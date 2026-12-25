"use client";

/**
 * Demo-only credential buttons (fill demo email/password).
 *
 * This is the ONLY place that renders demo credential controls. It returns
 * `null` unless `NEXT_PUBLIC_ENABLE_DEMO` is enabled (hidden in production
 * by default — see src/lib/auth/demo-mode.ts).
 */

import { isDemoEnabled } from "@/lib/auth/demo-mode";

export interface DemoAccount {
  email: string;
  password: string;
  title?: string;
  titleEn?: string;
  description?: string;
}

export interface DemoButtonsProps {
  accounts: DemoAccount[];
  onFill: (account: DemoAccount) => void;
  title?: string;
  description?: string;
  buttonLabel?: string;
  /** Show the account list (dashboard-style login) instead of a single card button. */
  showAccountList?: boolean;
  /** Render only a text button (pharmacist-style login). */
  inline?: boolean;
  className?: string;
  translate?: (ar: string, en: string) => string;
}

export function DemoButtons({
  accounts,
  onFill,
  title = "حساب تجريبي جاهز",
  description,
  buttonLabel = "ملء البيانات التجريبية",
  showAccountList = false,
  inline = false,
  className = "",
  translate,
}: DemoButtonsProps) {
  if (!isDemoEnabled()) return null;
  if (!accounts || accounts.length === 0) return null;

  const tr = translate ?? ((ar: string) => ar);
  const first = accounts[0];

  if (inline) {
    return (
      <button
        type="button"
        onClick={() => onFill(first)}
        className={`text-xs font-bold text-brand-blue hover:underline ${className}`}
      >
        {buttonLabel}
      </button>
    );
  }

  if (showAccountList) {
    return (
      <div
        className={`space-y-1.5 rounded-lg border border-teal/20 bg-teal/5 p-2 ${className}`}
        aria-label={title}
      >
        <p className="text-[10px] font-bold text-muted-foreground">{title}</p>
        {accounts.map((account) => (
          <button
            key={account.email}
            type="button"
            onClick={() => onFill(account)}
            className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-start text-[11px] hover:bg-card"
          >
            <span>
              <span className="block font-bold text-navy">
                {translate
                  ? translate(account.title || account.email, account.titleEn || account.title || account.email)
                  : account.title || account.email}
              </span>
              <span className="block text-muted-foreground" dir="ltr">
                {account.email}
              </span>
            </span>
            <span className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">
              {tr("تعبئة", "Fill")}
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => onFill(first)}
          className="mt-1 text-[11px] font-bold text-brand-blue hover:underline"
        >
          {buttonLabel}
        </button>
      </div>
    );
  }

  return (
    <div className={`rounded-lg border border-teal/20 bg-teal/10 p-4 ${className}`}>
      <div className="mb-2 flex items-center gap-2 text-teal">
        <span className="size-5" aria-hidden="true">
          ✓
        </span>
        <span className="font-semibold">{title}</span>
      </div>
      {description ? <p className="mb-3 text-sm text-teal/80">{description}</p> : null}
      <button
        type="button"
        onClick={() => onFill(first)}
        className="w-full rounded-md border border-teal/30 bg-card px-3 py-2 text-sm font-semibold text-navy transition-colors hover:bg-teal/5"
      >
        {buttonLabel}
      </button>
    </div>
  );
}
