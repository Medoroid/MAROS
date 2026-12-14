"use client";

import { forwardRef } from "react";
import { ChevronLeft, Home } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export const Breadcrumb = forwardRef(({ className, items, separator = <ChevronLeft className="size-4" />, ...props }, ref) => {
  return (
    <nav ref={ref} aria-label="مسار التنقل" className={cn("flex flex-wrap items-center gap-1.5 text-sm", className)} {...props}>
      <ol className="flex flex-wrap items-center gap-1.5" dir="ltr">
        {items.map((item, index) => (
          <li key={item.href || index} className="flex items-center gap-1.5">
            {index > 0 && (
              <span className="text-muted-foreground flex-shrink-0" aria-hidden="true">
                {separator}
              </span>
            )}
            {item.href ? (
              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-1 text-sm font-medium transition-colors",
                  index === items.length - 1 ? "text-navy" : "text-muted-foreground hover:text-navy"
                )}
                aria-current={index === items.length - 1 ? "page" : undefined}
              >
                {index === 0 && !item.label && <Home className="size-4" />}
                {item.label}
              </Link>
            ) : (
              <span className={cn("flex items-center gap-1 text-sm font-medium", index === 0 ? "text-navy" : "text-muted-foreground")}>
                {index === 0 && !item.label && <Home className="size-4" />}
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
});

Breadcrumb.displayName = "Breadcrumb";

export const BreadcrumbItem = ({ href, label, children }) => {
  return { href, label: children || label };
};

export function useBreadcrumb(pathname) {
  const segments = pathname.split("/").filter(Boolean);
  const items = [{ label: "الرئيسية", href: "/" }];

  let currentPath = "";
  for (const segment of segments) {
    currentPath += `/${segment}`;
    const label = segment
      .replace(/-/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
    items.push({ label, href: currentPath });
  }

  return items;
}