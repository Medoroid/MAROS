"use client";

import { forwardRef, useMemo } from "react";
import { cn } from "@/lib/utils";

export const Card = forwardRef(({ className, children, ...props }, ref) => {
  const cardClasses = useMemo(
    () =>
      cn(
        "surface rounded-lg overflow-hidden",
        "bg-card border border-border",
        className
      ),
    [className]
  );

  return (
    <div ref={ref} className={cardClasses} {...props}>
      {children}
    </div>
  );
});

Card.displayName = "Card";

export const CardHeader = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("px-5 py-4 border-b border-border", className)}
      {...props}
    >
      {children}
    </div>
  );
});

CardHeader.displayName = "CardHeader";

export const CardTitle = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <h3
      ref={ref}
      className={cn("text-lg font-bold text-navy", className)}
      {...props}
    >
      {children}
    </h3>
  );
});

CardTitle.displayName = "CardTitle";

export const CardDescription = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <p
      ref={ref}
      className={cn("mt-1 text-sm text-muted-foreground", className)}
      {...props}
    >
      {children}
    </p>
  );
});

CardDescription.displayName = "CardDescription";

export const CardContent = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <div ref={ref} className={cn("px-5 py-4", className)} {...props}>
      {children}
    </div>
  );
});

CardContent.displayName = "CardContent";

export const CardFooter = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("px-5 py-3 border-t border-border bg-muted/30 flex items-center gap-2", className)}
      {...props}
    >
      {children}
    </div>
  );
});

CardFooter.displayName = "CardFooter";

export const CardAction = forwardRef(({ className, children, align = "end", ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        "px-5 py-3 border-t border-border flex items-center gap-2",
        align === "start" && "justify-start",
        align === "center" && "justify-center",
        align === "end" && "justify-end",
        align === "between" && "justify-between",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});

CardAction.displayName = "CardAction";