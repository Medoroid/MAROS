"use client";

import { useState, useCallback } from "react";
import { Filter, ChevronUp, ChevronDown, Clock, Pill } from "lucide-react";
import { Button } from "@/components/ui";
import { Select } from "@/components/ui";
import { cn } from "@/lib/utils";

/**
 * Pharmacy Product Filters
 * Filter and sort products within a pharmacy.
 */
export function PharmacyProductFilters({
  filters,
  onFiltersChange,
  categories = [],
}) {
  const [expanded, setExpanded] = useState(false);

  const availabilityOptions = [
    { value: "all", label: "الجميع" },
    { value: "in_stock", label: "متوفر فقط" },
    { value: "low_stock", label: "كمية محدودة فقط" },
    { value: "out_of_stock", label: "غير متوفر" },
  ];

  const sortOptions = [
    { value: "name_asc", label: "الاسم (أ إلى ي)" },
    { value: "name_desc", label: "الاسم (ي إلى أ)" },
    { value: "price_asc", label: "السعر (الأقل للأعلى)" },
    { value: "price_desc", label: "السعر (الأعلى للأقل)" },
  ];

  const toggleFilters = useCallback(() => setExpanded((prev) => !prev), []);

  const handleChange = useCallback(
    (key, value) => {
      onFiltersChange?.({ ...filters, [key]: value });
    },
    [filters, onFiltersChange]
  );

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="sm"
          onClick={toggleFilters}
          className="flex items-center gap-1 text-navy hover:bg-muted"
        >
          {expanded ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
          <span>تصفية المنتجات</span>
          {filters.availability !== "all" || filters.sort !== "name_asc" && (
            <span className="ml-1 bg-teal text-white text-[10px] px-1.5 py-0.5 rounded-full">
              فعال
            </span>
          )}
        </Button>
      </div>

      {expanded && (
        <div className="space-y-4 pt-3 border-t border-border">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Select
              label="التوفر"
              value={filters.availability || "all"}
              options={availabilityOptions}
              onValueChange={(v) => handleChange("availability", v)}
              placeholder="اختر التوفر"
            />
            <Select
              label="التصنيف"
              value={filters.category || ""}
              options={categories.map((c) => ({ value: c.id, label: c.label }))}
              onValueChange={(v) => handleChange("category", v || undefined)}
              placeholder="اختر التصنيف"
            />
            <Select
              label="ترتيب حسب"
              value={filters.sort || "name_asc"}
              options={sortOptions}
              onValueChange={(v) => handleChange("sort", v)}
              placeholder="اختر الترتيب"
            />
            <Button
              variant="outline"
              onClick={() => onFiltersChange?.({ availability: "all", category: undefined, sort: "name_asc" })}
              className="w-full"
            >
              إعادة التعيين
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
