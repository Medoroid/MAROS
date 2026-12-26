"use client";

import { Children, cloneElement, forwardRef, isValidElement, useMemo } from "react";
import { cn } from "@/lib/utils";

const variants = {
  primary: "bg-navy text-primary-foreground hover:bg-navy/90",
  teal: "bg-teal text-primary-foreground hover:bg-teal/90",
  outline: "border bg-card text-navy hover:bg-muted",
  ghost: "text-navy hover:bg-muted",
  destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  success: "bg-success text-white hover:bg-success/90",
};

const sizes = {
  sm: "h-9 px-3 text-xs",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-6 text-base",
  icon: "h-11 w-11 p-0",
};

function Spinner() {
  return (
    <svg
      className="animate-spin h-4 w-4"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

export const Button = forwardRef(
  (
    {
      variant = "primary",
      size = "md",
      className,
      children,
      disabled,
      loading,
      leftIcon,
      rightIcon,
      fullWidth,
      asChild = false,
      type = "button",
      onClick,
      ...props
    },
    ref
  ) => {
    const baseClasses = useMemo(
      () =>
        cn(
          "inline-flex items-center justify-center gap-2 rounded-md font-bold transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "active:scale-[0.98]",
          variants[variant],
          sizes[size],
          fullWidth && "w-full",
          className
        ),
      [variant, size, fullWidth, className]
    );

    const isDisabled = Boolean(disabled || loading);
    const leading = loading ? (
      <Spinner />
    ) : leftIcon ? (
      <span aria-hidden="true">{leftIcon}</span>
    ) : null;
    const trailing = !loading && rightIcon ? <span aria-hidden="true">{rightIcon}</span> : null;

    if (asChild) {
      const child = Children.only(children);
      if (!isValidElement(child)) return null;

      const childProps = child.props || {};
      const childDisabled = Boolean(childProps.disabled);
      const childOnClick = childProps.onClick;
      const mergedProps = {
        ...props,
        ...childProps,
        className: cn(baseClasses, isDisabled && "pointer-events-none opacity-50", childProps.className),
        ref: (node) => {
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
          const childRef = childProps.ref;
          if (typeof childRef === "function") childRef(node);
          else if (childRef) childRef.current = node;
        },
        onClick: (event) => {
          if (isDisabled) {
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          childOnClick?.(event);
          if (!event.defaultPrevented) onClick?.(event);
        },
      };

      if (child.type === "button") {
        mergedProps.disabled = isDisabled || childDisabled;
      } else if (isDisabled || childDisabled) {
        mergedProps["aria-disabled"] = true;
        mergedProps.tabIndex = childProps.tabIndex ?? -1;
      }

      const childChildren = childProps.children;
      if (leading || trailing) {
        // eslint-disable-next-line react-hooks/refs -- Slot pattern: mergedProps.ref is a callback ref invoked on commit, never read during render.
        return cloneElement(child, mergedProps, leading, childChildren, trailing);
      }
      // eslint-disable-next-line react-hooks/refs -- Slot pattern: mergedProps.ref is a callback ref invoked on commit, never read during render.
      return cloneElement(child, mergedProps);
    }

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={baseClasses}
        onClick={onClick}
        {...props}
      >
        {leading}
        {children}
        {trailing}
      </button>
    );
  }
);

Button.displayName = "Button";

export const IconButton = forwardRef(
  ({ variant = "ghost", size = "icon", className, children, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        className={cn("p-0", className)}
        {...props}
      >
        {children}
      </Button>
    );
  }
);

IconButton.displayName = "IconButton";
