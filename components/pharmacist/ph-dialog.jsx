"use client";

import { useCallback, useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Accessible demo dialog: focus trap, Escape to close, backdrop click,
 * restore focus to the trigger. Used for previews and confirmations.
 */
export function PhDialog({ open, title, description, onClose, children, footer, size = "md" }) {
  const headingId = useId();
  const descriptionId = useId();
  const panelRef = useRef(null);
  const restoreRef = useRef(null);
  const close = useCallback(() => onClose?.(), [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    restoreRef.current = document.activeElement;
    const onKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      const root = panelRef.current;
      if (!root) return;
      const focusables = Array.from(
        root.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const timer = window.setTimeout(() => {
      const root = panelRef.current;
      const target =
        root?.querySelector("[data-autofocus]") ??
        root?.querySelector("button, input, textarea, select, [href]");
      target?.focus?.();
    }, 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
      restoreRef.current?.focus?.();
    };
  }, [open, close]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-navy/40 md:place-items-center md:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        aria-describedby={description ? descriptionId : undefined}
        className={cn(
          "flex max-h-[92vh] w-full flex-col overflow-hidden bg-card",
          size === "lg" ? "md:max-w-3xl" : "md:max-w-lg",
        )}
      >
        <header className="flex items-start gap-3 border-b px-4 py-3">
          <div className="min-w-0 flex-1">
            <h2 id={headingId} className="text-sm font-bold text-navy">{title}</h2>
            {description && <p id={descriptionId} className="mt-1 text-[11px] leading-5 text-muted-foreground">{description}</p>}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="إغلاق النافذة"
            className="grid size-8 shrink-0 place-items-center rounded border text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap items-center justify-end gap-2 border-t px-4 py-3">{footer}</footer>}
      </div>
    </div>
  );
}
