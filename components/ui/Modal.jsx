"use client";

import { forwardRef, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export const Modal = forwardRef(
  (
    {
      open,
      onClose,
      title,
      description,
      children,
      size = "md",
      className,
      showClose = true,
      closeOnOverlayClick = true,
      closeOnEscape = true,
      ...props
    },
    ref
  ) => {
    const overlayRef = useRef(null);
    const contentRef = useRef(null);
    const previousActiveElement = useRef(null);

    const sizes = {
      sm: "max-w-sm",
      md: "max-w-md",
      lg: "max-w-lg",
      xl: "max-w-xl",
      "2xl": "max-w-2xl",
      full: "max-w-[90vw]",
    };

    const handleKeyDown = useCallback(
      (e) => {
        if (!closeOnEscape) return;
        if (e.key === "Escape") {
          e.preventDefault();
          onClose?.();
        }
        if (e.key !== "Tab") return;
        const focusableElements = contentRef.current?.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusableElements?.length) return;
        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      },
      [closeOnEscape, onClose]
    );

    useEffect(() => {
      if (open) {
        previousActiveElement.current = document.activeElement;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", handleKeyDown);
        const focusTimer = setTimeout(() => contentRef.current?.focus(), 0);
        return () => {
          document.body.style.overflow = "";
          document.removeEventListener("keydown", handleKeyDown);
          clearTimeout(focusTimer);
          previousActiveElement.current?.focus?.();
        };
      }
    }, [open, handleKeyDown]);

    if (!open) return null;

    const modalContent = (
      <div
        className={cn(
          "fixed inset-0 z-50 grid place-items-center bg-navy/40 p-4",
          "animate-in fade-in-200"
        )}
        onClick={(e) => {
          if (closeOnOverlayClick && e.target === e.currentTarget) {
            onClose?.();
          }
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "modal-title" : undefined}
        aria-describedby={description ? "modal-description" : undefined}
        ref={overlayRef}
      >
        <div
          ref={contentRef}
          tabIndex={-1}
          className={cn(
            "w-full bg-card rounded-xl shadow-xl animate-in slide-in-from-top-4 duration-200",
            sizes[size],
            className
          )}
          {...props}
        >
          {(title || showClose) && (
            <div className="flex items-start justify-between gap-4 p-5 border-b border-border">
              <div className="flex-1 min-w-0">
                {title && (
                  <h2 id="modal-title" className="text-lg font-bold text-navy">
                    {title}
                  </h2>
                )}
                {description && (
                  <p id="modal-description" className="mt-1 text-sm text-muted-foreground">
                    {description}
                  </p>
                )}
              </div>
              {showClose && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  aria-label="إغلاق"
                  className="flex-shrink-0 text-muted-foreground hover:text-navy"
                >
                  <X className="size-5" />
                </Button>
              )}
            </div>
          )}
          <div className="p-5">{children}</div>
        </div>
      </div>
    );

    if (typeof window === "undefined") return null;
    return createPortal(modalContent, document.body);
  }
);

Modal.displayName = "Modal";

export const ConfirmDialog = ({
  open,
  onClose,
  onConfirm,
  title = "تأكيد الإجراء",
  description = "هل أنت متأكد من تنفيذ هذا الإجراء؟ لا يمكن التراجع عنه.",
  confirmText = "تأكيد",
  cancelText = "إلغاء",
  variant = "destructive",
  loading,
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="sm">
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          {cancelText}
        </Button>
        <Button variant={variant} onClick={onConfirm} loading={loading}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
};

export const AlertDialog = ({
  open,
  onClose,
  title = "تنبيه",
  description,
  children,
  actionText = "موافق",
  variant = "primary",
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} size="sm">
      {children}
      <div className="flex justify-end pt-4">
        <Button variant={variant} onClick={onClose}>
          {actionText}
        </Button>
      </div>
    </Modal>
  );
};

export const FormDialog = ({
  open,
  onClose,
  onSubmit,
  title,
  description,
  children,
  submitText = "حفظ",
  cancelText = "إلغاء",
  loading,
  variant = "primary",
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description}>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }}>
        {children}
        <div className="flex justify-end gap-2 pt-4 border-t border-border mt-4">
          <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
            {cancelText}
          </Button>
          <Button type="submit" variant={variant} loading={loading}>
            {submitText}
          </Button>
        </div>
      </form>
    </Modal>
  );
};