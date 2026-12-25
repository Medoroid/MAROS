"use client";

import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

/** Arabic loading state for real backend data fetching. */
export function LoadingState({
  message = "جاري التحميل...",
  className,
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("flex flex-col items-center justify-center gap-3 rounded-lg border bg-card px-6 py-12 text-center", className)}
    >
      <Loader2 className="size-7 animate-spin text-navy" aria-hidden="true" />
      <p className="text-sm font-semibold text-navy">{message}</p>
    </div>
  );
}

/** Arabic error state with optional retry action. */
export function ErrorState({
  title = "تعذّر تحميل البيانات",
  message = "حدث خطأ أثناء الاتصال بالخادم. يرجى المحاولة مرة أخرى.",
  onRetry,
  retryLabel = "إعادة المحاولة",
  className,
}) {
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 px-6 py-12 text-center", className)}
    >
      <AlertTriangle className="size-8 text-destructive" aria-hidden="true" />
      <p className="text-base font-bold text-destructive">{title}</p>
      <p className="max-w-md text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button type="button" variant="outline" onClick={onRetry} className="mt-2 gap-2">
          <RefreshCw className="size-4" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
