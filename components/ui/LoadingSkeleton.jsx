"use client";

import { forwardRef, useMemo } from "react";
import { cn } from "@/lib/utils";

export const Skeleton = forwardRef(
  ({ className, variant = "rect", width, height, animation = "pulse", ...props }, ref) => {
    const baseClasses = useMemo(
      () =>
        cn(
          "bg-muted overflow-hidden",
          "animate-pulse",
          variant === "circle" && "rounded-full",
          variant === "rect" && "rounded-md",
          variant === "text" && "rounded h-4",
          width && `w-[${width}]`,
          height && `h-[${height}]`,
          className
        ),
      [variant, width, height, className]
    );

    return (
      <div ref={ref} className={baseClasses} style={{ width, height }} {...props} />
    );
  }
);

Skeleton.displayName = "Skeleton";

export const SkeletonText = ({ lines = 3, className, width = "100%" }) => (
  <div className={cn("space-y-2", className)} style={{ width }}>
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton key={i} variant="text" width={i === lines - 1 ? "60%" : "100%"} />
    ))}
  </div>
);

export const SkeletonCard = ({ className, image = true, lines = 3 }) => (
  <div className={cn("surface overflow-hidden", className)}>
    {image && <Skeleton className="h-40 w-full" />}
    <div className="p-4 space-y-3">
      <Skeleton variant="text" width="40%" />
      <SkeletonText lines={lines} />
    </div>
  </div>
);

export const SkeletonTable = ({ rows = 5, columns = 4, className }) => (
  <div className={cn("border border-border rounded-lg overflow-hidden", className)}>
    <div className="h-11 bg-muted/50 border-b border-border" />
    {Array.from({ length: rows }).map((_, rowIndex) => (
      <div key={rowIndex} className={cn("flex border-b border-border last:border-b-0", rowIndex % 2 === 0 && "bg-muted/30")}>
        {Array.from({ length: columns }).map((_, colIndex) => (
          <Skeleton key={colIndex} className="flex-1 h-11 px-3 m-2" variant="rect" />
        ))}
      </div>
    ))}
  </div>
);

export const SkeletonList = ({ items = 5, className, renderItem }) => (
  <div className={cn("space-y-3", className)}>
    {Array.from({ length: items }).map((_, i) => (
      <div key={i} className="animate-pulse">
        {renderItem ? renderItem(i) : <Skeleton className="h-16 w-full rounded-md" />}
      </div>
    ))}
  </div>
);

export const SkeletonAvatar = ({ size = "md", className }) => {
  const sizes = {
    xs: "h-6 w-6",
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
    xl: "h-16 w-16",
  };
  return <Skeleton className={cn(sizes[size], "rounded-full", className)} />;
};

export const SkeletonButton = ({ size = "md", className }) => {
  const sizes = {
    sm: "h-9 w-24",
    md: "h-11 w-32",
    lg: "h-12 w-40",
  };
  return <Skeleton className={cn(sizes[size], "rounded-md", className)} />;
};

export const SkeletonInput = ({ className }) => (
  <Skeleton className={cn("h-11 w-full rounded-md", className)} />
);

export const SkeletonSelect = ({ className }) => (
  <Skeleton className={cn("h-11 w-full rounded-md", className)} />
);

export const PageSkeleton = ({ className }) => (
  <div className={cn("space-y-6 px-4 py-4 md:px-6 md:py-8", className)}>
    <div className="flex items-center justify-between">
      <Skeleton className="h-8 w-48" />
      <SkeletonButton size="md" />
    </div>
    <Skeleton className="h-1 w-full" variant="rect" />
    <SkeletonCard />
    <SkeletonCard />
    <SkeletonCard />
  </div>
);

export const DashboardSkeleton = ({ className }) => (
  <div className={cn("space-y-6 px-4 py-4 md:px-6 md:py-8", className)}>
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <SkeletonCard className="h-28" image={false} lines={1} />
      <SkeletonCard className="h-28" image={false} lines={1} />
      <SkeletonCard className="h-28" image={false} lines={1} />
      <SkeletonCard className="h-28" image={false} lines={1} />
    </div>
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
      {[...Array(4)].map((_, i) => <SkeletonCard key={i} className="h-64" image={false} lines={2} />)}
      {[...Array(3)].map((_, i) => <SkeletonCard key={i + 4} className="h-64" image={false} lines={2} />)}
    </div>
  </div>
);

export const MedicineCardSkeleton = ({ className }) => (
  <div className={cn("surface p-4 flex gap-3", className)}>
    <SkeletonAvatar size="lg" />
    <div className="flex-1 min-w-0 space-y-2">
      <Skeleton variant="text" width="60%" />
      <Skeleton variant="text" width="40%" />
      <Skeleton variant="text" width="80%" />
      <div className="flex items-center gap-2">
        <SkeletonButton size="sm" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
    </div>
  </div>
);

export const PharmacyCardSkeleton = ({ className }) => (
  <div className={cn("surface p-4 space-y-3", className)}>
    <div className="flex items-start gap-3">
      <SkeletonAvatar size="xl" />
      <div className="flex-1 min-w-0 space-y-1">
        <Skeleton variant="text" width="50%" />
        <Skeleton variant="text" width="70%" />
        <Skeleton variant="text" width="40%" />
      </div>
    </div>
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <Skeleton className="h-4 w-24 rounded" />
      <Skeleton className="h-4 w-20 rounded" />
      <Skeleton className="h-4 w-16 rounded" />
    </div>
    <div className="flex gap-2">
      <SkeletonButton size="sm" />
      <SkeletonButton size="sm" variant="outline" />
    </div>
  </div>
);