"use client";

import { forwardRef, useId } from "react";
import { cn } from "@/lib/utils";

export const Input = forwardRef(
  (
    {
      label,
      error,
      hint,
      className,
      id: providedId,
      type = "text",
      leftIcon,
      rightIcon,
      leftElement,
      rightElement,
      fullWidth = true,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(" ") || undefined;

    return (
      <div className={cn("w-full", fullWidth && "max-w-full", className)}>
        {label && (
          <label
            htmlFor={id}
            className="block mb-1.5 text-sm font-semibold text-navy"
          >
            {label}
            {props.required && (
              <span className="text-destructive ml-1" aria-hidden="true">*</span>
            )}
          </label>
        )}
        <div className="relative">
          {(leftIcon || leftElement) && (
            <div
              className="absolute inset-y-0 start-0 flex items-center ps-3 text-muted-foreground pointer-events-none"
              aria-hidden="true"
            >
              {leftElement || leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={id}
            type={type}
            className={cn(
              "w-full h-11 rounded-md border bg-background px-3 text-sm outline-none transition-colors",
              "placeholder:text-muted-foreground",
              "focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/10",
              "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted",
              "aria-invalid:focus:border-destructive aria-invalid:focus:ring-destructive/10",
              leftIcon || leftElement ? "ps-10" : "ps-3",
              rightIcon || rightElement ? "pe-10" : "pe-3",
              error && "border-destructive focus:border-destructive focus:ring-destructive/10",
              className
            )}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={describedBy}
            aria-required={props.required}
            {...props}
          />
          {(rightIcon || rightElement) && (
            <div
              className="absolute inset-y-0 end-0 flex items-center pe-3 text-muted-foreground pointer-events-none"
              aria-hidden="true"
            >
              {rightElement || rightIcon}
            </div>
          )}
        </div>
        {error && (
          <p
            id={errorId}
            className="mt-1.5 text-sm text-destructive flex items-center gap-1"
            role="alert"
          >
            <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={hintId} className="mt-1.5 text-sm text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

export const Textarea = forwardRef(
  (
    {
      label,
      error,
      hint,
      className,
      id: providedId,
      rows = 4,
      fullWidth = true,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(" ") || undefined;

    return (
      <div className={cn("w-full", fullWidth && "max-w-full", className)}>
        {label && (
          <label
            htmlFor={id}
            className="block mb-1.5 text-sm font-semibold text-navy"
          >
            {label}
            {props.required && (
              <span className="text-destructive ml-1" aria-hidden="true">*</span>
            )}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          rows={rows}
          className={cn(
            "w-full rounded-md border bg-background px-3 py-2.5 text-sm outline-none transition-colors resize-y min-h-[100px]",
            "placeholder:text-muted-foreground",
            "focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/10",
            "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted",
            error && "border-destructive focus:border-destructive focus:ring-destructive/10",
            className
          )}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={describedBy}
          aria-required={props.required}
          {...props}
        />
        {error && (
          <p
            id={errorId}
            className="mt-1.5 text-sm text-destructive flex items-center gap-1"
            role="alert"
          >
            <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={hintId} className="mt-1.5 text-sm text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";

export const Label = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <label
      ref={ref}
      className={cn("block text-sm font-semibold text-navy", className)}
      {...props}
    >
      {children}
    </label>
  );
});

Label.displayName = "Label";