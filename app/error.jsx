"use client";

import Link from "next/link";

/**
 * Route error boundary (PRD §4A). Sits inside the root layout, so design-system
 * styles are available. Customer-facing: no stack traces or internal details in
 * production; `reset` re-renders the failed segment without claiming success.
 */
export default function AppError({ error, reset }) {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <div className="surface w-full max-w-md p-8 text-center" role="alert">
        <h1 className="text-lg font-bold text-navy md:text-xl">حصلت مشكلة غير متوقعة</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          الصفحة دي مقدرتش تفتح دلوقتي. جرّب تاني، ولو استمرت المشكلة ارجع للرئيسية.
        </p>
        {process.env.NODE_ENV !== "production" && error?.message ? (
          <pre
            dir="ltr"
            className="mt-4 max-h-32 overflow-auto rounded-md bg-muted p-3 text-start text-[10px] text-muted-foreground"
          >
            {String(error.message)}
          </pre>
        ) : null}
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button
            onClick={() => reset()}
            className="inline-flex h-11 items-center justify-center rounded-md bg-navy px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-navy/90"
          >
            جرّب تاني
          </button>
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center rounded-md border bg-card px-4 text-sm font-bold text-navy transition-colors hover:bg-muted"
          >
            الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
