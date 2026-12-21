"use client";

import { useState, useMemo, useCallback } from "react";
import { Search, Filter, Clock, Pill } from "lucide-react";
import { toast } from "sonner";
import { Card, CardHeader, CardTitle, CardContent, Button } from "@/components/ui";
import { EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { egp } from "@/lib/data";
import { PharmacyProductSearch } from "./PharmacyProductSearch";
import { PharmacyProductFilters } from "./PharmacyProductFilters";
import { PharmacyProductCard } from "./PharmacyProductCard";

/**
 * Pharmacy Products Grid
 * Full product search and listing interface for a pharmacy.
 */
export function PharmacyProductsGrid({ pharmacy, offers, loading, error }) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({
    availability: "all",
    category: undefined,
    sort: "name_asc",
  });
  const [showFilters, setShowFilters] = useState(false);

  const categories = useMemo(() => {
    const catSet = new Set();
    offers.forEach((o) => {
      if (o.medicine?.category) catSet.add(o.medicine.category);
    });
    return Array.from(catSet).map((id) => ({
      id,
      label: {
        pain: "مسكنات",
        cold: "برد وحساسية",
        stomach: "معدة وهضم",
        heart: "قلب وضغط",
        antibiotic: "مضادات حيوية",
        vitamins: "فيتامينات ومكملات",
        mental: "صحة نفسية",
        diabetes: "سكري",
        dermatology: "جلدية",
        eye: "عيون",
        respiratory: "تنفسي",
      }[id] || id,
    }));
  }, [offers]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let result = offers.filter((o) => {
      const med = o.medicine;
      if (!med) return false;

      // Search query filter
      if (query) {
        const q = query.toLowerCase();
        const match =
          med.nameAr?.toLowerCase().includes(q) ||
          med.name?.toLowerCase().includes(q) ||
          med.ingredient?.toLowerCase().includes(q) ||
          med.strength?.toLowerCase().includes(q);
        if (!match) return false;
      }

      // Availability filter
      if (filters.availability === "in_stock" && o.stock !== "in_stock" && o.stock !== "in") {
        return false;
      }
      if (filters.availability === "low_stock" && o.stock !== "low_stock" && o.stock !== "low") {
        return false;
      }
      if (filters.availability === "out_of_stock" && o.stock !== "out_of_stock" && o.stock !== "out") {
        return false;
      }

      // Category filter
      if (filters.category && med.category !== filters.category) {
        return false;
      }

      return true;
    });

    // Sort
    result.sort((a, b) => {
      const ma = a.medicine;
      const mb = b.medicine;
      if (!ma || !mb) return 0;

      switch (filters.sort) {
        case "name_asc":
          return (ma.nameAr || ma.name || "").localeCompare(mb.nameAr || mb.name || "", "ar");
        case "name_desc":
          return (mb.nameAr || mb.name || "").localeCompare(ma.nameAr || ma.name || "", "ar");
        case "price_asc":
          return (a.effectivePrice || a.price || 0) - (b.effectivePrice || b.price || 0);
        case "price_desc":
          return (b.effectivePrice || b.price || 0) - (a.effectivePrice || a.price || 0);
        default:
          return 0;
      }
    });

    return result;
  }, [offers, query, filters]);

  const handleSearch = useCallback((q) => {
    setQuery(q);
  }, []);

  const handleClearSearch = useCallback(() => {
    setQuery("");
  }, []);

  const handleFiltersChange = useCallback((next) => {
    setFilters(next);
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 space-y-6">
          <div className="flex items-center gap-2">
            <Search className="size-5 text-muted-foreground" />
            <h3 className="font-semibold text-navy">البحث عن الأدوية</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <ProductSkeleton key={i} />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-destructive">
          <p>تعذر تحميل المنتجات. يرجى المحاولة مرة أخرى.</p>
          <Button variant="outline" onClick={() => window.location.reload()} className="mt-4">
            إعادة المحاولة
          </Button>
        </CardContent>
      </Card>
    );
  }

  const totalResults = filteredProducts.length;
  const hasResults = totalResults > 0;

  return (
    <section className="space-y-5">
      {/* Search & filters header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="flex-1">
          <PharmacyProductSearch
            query={query}
            onQueryChange={setQuery}
            onClear={handleClearSearch}
            onSearch={handleSearch}
            loading={loading}
          />
        </div>
        <div className="flex items-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters((prev) => !prev)}
            className="flex items-center gap-1 text-navy hover:bg-muted"
          >
            <Filter className="size-3" />
            <span>تصفية</span>
            {filters.availability !== "all" || filters.category && (
              <span className="ml-1 bg-teal text-white text-[10px] px-1.5 py-0.5 rounded-full">
                فعال
              </span>
            )}
          </Button>
        </div>
      </div>

      {showFilters && (
        <PharmacyProductFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          categories={categories}
        />
      )}

      {/* Results summary */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="font-medium text-navy">
            {n(totalResults)} نتيجة
          </span>
          {query && (
            <span>لبحث &quot;{query}&quot;</span>
          )}
        </div>
        <div className="text-xs text-muted-foreground">
          flextures تم عرضها حسب التحديد الحالي
        </div>
      </div>

      {/* Products grid */}
      {!hasResults ? (
        <EmptyState
          illustration="medicines"
          title={query ? "لا توجد أدوية تطابق بحثك" : "لا توجد أدوية متاحة"}
          description={
            query
              ? "حاول تعديل كلمة البحث أو إزالة الفلاتر المطبقة."
              : "هذه الصيدلية لا تحتوي على أدوية مسجلة حالياً."
          }
          action={{
            label: query ? "مسح البحث" : "عرض كل الأدوية",
            onClick: handleClearSearch,
            variant: "outline",
          }}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProducts.map((offer) => (
            <PharmacyProductCard key={offer.id} offer={offer} pharmacy={pharmacy} />
          ))}
        </div>
      )}
    </section>
  );
}

function n(v) {
  return new Intl.NumberFormat("ar-EG").format(v);
}

function ProductSkeleton() {
  return (
    <div className="surface p-4 rounded-xl border border-border animate-pulse">
      <div className="flex gap-4">
        <div className="size-14 rounded-xl bg-muted" />
        <div className="flex-1 space-y-3">
          <div className="h-4 w-3/4 bg-muted rounded" />
          <div className="h-3 w-1/2 bg-muted rounded" />
          <div className="flex items-baseline gap-1 mt-2">
            <div className="h-6 w-1/3 bg-muted rounded" />
            <div className="h-4 w-1/4 bg-muted rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}
