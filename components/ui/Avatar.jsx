"use client";

import { forwardRef, useMemo } from "react";
import { cn } from "@/lib/utils";

const sizes = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-16 w-16 text-lg",
  "2xl": "h-20 w-20 text-xl",
};

export const Avatar = forwardRef(
  ({ src, alt, fallback, size = "md", className, shape = "circle", ...props }, ref) => {
    const sizeClasses = useMemo(() => sizes[size], [size]);
    const shapeClasses = useMemo(() => (shape === "square" ? "rounded-md" : "rounded-full"), [shape]);

    const initials = useMemo(() => {
      if (!fallback) return "?";
      const parts = fallback.trim().split(/\s+/);
      if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }, [fallback]);

    const bgColor = useMemo(() => {
      if (!fallback) return "bg-muted";
      let hash = 0;
      for (let i = 0; i < fallback.length; i++) {
        hash = fallback.charCodeAt(i) + ((hash << 5) - hash);
      }
      const hue = Math.abs(hash) % 360;
      return `bg-[hsl(${hue},60%,45%)]`;
    }, [fallback]);

    return (
      <div
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-bold text-primary-foreground",
          "overflow-hidden",
          sizeClasses,
          shapeClasses,
          bgColor,
          className
        )}
        {...props}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- avatars may use blob/data URLs that next/image cannot optimize
          <img
            src={src}
            alt={alt || fallback || "Avatar"}
            decoding="async"
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <span aria-hidden="true">{initials}</span>
        )}
      </div>
    );
  }
);

Avatar.displayName = "Avatar";

export const AvatarGroup = ({ children, max = 5, className, size = "md", ...props }) => {
  const kids = Array.isArray(children) ? children : [children];
  const visible = kids.slice(0, max);
  const remaining = kids.length - max;

  return (
    <div className={cn("flex -space-x-2", className)} {...props}>
      {visible.map((child, index) =>
        React.cloneElement(child, {
          key: index,
          size,
          className: cn("border-2 border-card", child.props.className),
        })
      )}
      {remaining > 0 && (
        <Avatar
          size={size}
          fallback={`+${remaining}`}
          className="bg-muted text-muted-foreground border-2 border-card"
        />
      )}
    </div>
  );
};

import React from "react";