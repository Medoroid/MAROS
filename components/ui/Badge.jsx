"use client";

import { forwardRef, useMemo } from "react";
import { cn } from "@/lib/utils";

const variants = {
  default: "bg-muted text-muted-foreground",
  primary: "bg-navy text-primary-foreground",
  teal: "bg-teal text-primary-foreground",
  success: "bg-success text-white",
  warning: "bg-warning text-white",
  destructive: "bg-destructive text-white",
  info: "bg-brand-blue text-white",
  outline: "border border-border bg-transparent text-navy",
  stock_in: "bg-soft-teal text-accent-foreground",
  stock_low: "bg-soft-warning text-warning",
  stock_out: "bg-muted text-muted-foreground",
  rx: "inline-flex items-center rounded border border-brand-blue/30 bg-soft-blue px-1.5 py-0.5 text-[11px] font-semibold text-brand-blue",
};

const sizes = {
  sm: "px-1.5 py-0.5 text-[11px]",
  md: "px-2 py-0.5 text-xs",
  lg: "px-3 py-1 text-sm",
};

export const Badge = forwardRef(
  ({ variant = "default", size = "md", className, children, dot, ...props }, ref) => {
    const baseClasses = useMemo(
      () =>
        cn(
          "inline-flex items-center gap-1.5 rounded-full font-semibold",
          "transition-colors",
          variants[variant],
          sizes[size],
          className
        ),
      [variant, size, className]
    );

    return (
      <span ref={ref} className={baseClasses} {...props}>
        {dot && (
          <span
            className={cn(
              "size-1.5 rounded-full flex-shrink-0",
              dot === "success" && "bg-success",
              dot === "warning" && "bg-warning",
              dot === "destructive" && "bg-destructive",
              dot === "info" && "bg-brand-blue",
              dot === "default" && "bg-muted-foreground"
            )}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = "Badge";

export const StockBadge = ({ stock, className }) => {
  const map = {
    in: { variant: "stock_in", label: "متوفر", dot: "success" },
    low: { variant: "stock_low", label: "كمية محدودة", dot: "warning" },
    out: { variant: "stock_out", label: "غير متوفر حاليًا", dot: "destructive" },
  };
  const aliases = {
    in_stock: "in",
    low_stock: "low",
    out_of_stock: "out",
  };
  const config = map[aliases[stock] || stock] || map.out;
  return <Badge variant={config.variant} dot={config.dot} className={className}>{config.label}</Badge>;
};

export const RxBadge = ({ className }) => (
  <Badge variant="rx" className={className}>يحتاج روشتة</Badge>
);

export const StatusBadge = ({ status, className }) => {
  const configs = {
    // Patient order statuses
    awaiting_rx: { variant: "info", label: "في انتظار مراجعة الروشتة" },
    received: { variant: "teal", label: "تم استلام الطلب" },
    preparing: { variant: "warning", label: "الصيدلية بتجهز الطلب" },
    out: { variant: "primary", label: "الطلب خرج للتوصيل" },
    delivered: { variant: "success", label: "تم تسليم الطلب" },
    cancelled: { variant: "destructive", label: "ملغي" },
    // Purchase order statuses
    draft: { variant: "default", label: "مسودة" },
    submitted: { variant: "info", label: "مرسل" },
    accepted: { variant: "teal", label: "مقبول" },
    under_review: { variant: "warning", label: "قيد المراجعة" },
    ready_to_ship: { variant: "primary", label: "جاهز للشحن" },
    shipped: { variant: "primary", label: "تم الشحن" },
    // Return statuses
    requested: { variant: "info", label: "مطلوب" },
    approved: { variant: "teal", label: "موافق عليه" },
    rejected: { variant: "destructive", label: "مرفوض" },
    received_return: { variant: "warning", label: "تم الاستلام" },
    inspected: { variant: "primary", label: "تم الفحص" },
    restocked: { variant: "success", label: "أعيد للمخزون" },
    damaged: { variant: "destructive", label: "تالف" },
  };
  const config = configs[status] || { variant: "default", label: status };
  return <Badge variant={config.variant} className={className}>{config.label}</Badge>;
};

export const CategoryBadge = ({ category, className }) => {
  const labels = {
    pain: "مسكنات",
    cold: "برد وحساسية",
    stomach: "معدة وهضم",
    heart: "قلب وضغط",
    antibiotic: "مضادات حيوية",
    vitamins: "فيتامينات",
    mental: "صحة نفسية",
    diabetes: "سكري",
    dermatology: "جلدية",
    eye: "عيون",
    respiratory: "تنفسي",
  };
  return <Badge variant="outline" className={className}>{labels[category] || category}</Badge>;
};