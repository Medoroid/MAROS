"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Search, Filter, X, ChevronDown, Pills, Factory, Tag } from "lucide-react";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Select } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Badge, StockBadge, CategoryBadge, RxBadge } from "@/components/ui";
import { MedicineThumb } from "@/components/maros";
import { EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { n, egp } from "@/lib/data";
import { mockPatientService } from "@/services/mock/patient.service";
import { medicines, categories, dosageForms, manufacturers, strengths } from "@/data/mock";

const categoryOptions = categories.map((c) => ({ value: c.id, label: c.label }));
const formOptions = dosageForms.map((f) => ({ value: f, label: f }));
const manufacturerOptions = manufacturers.map((m) => ({ value: m, label: m }));
const strengthOptions = strengths.map((s) => ({ value: s, label: s }));

export default function PatientMedicineSearchClient() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "");
  const [selectedForm, setSelectedForm] = useState(searchParams.get("form") || "");
  const [selectedManufacturer, setSelectedManufacturer] = useState(searchParams.get("manufacturer") || "");
  const [priceMin, setPriceMin] = useState(searchParams.get("priceMin") || "");
  const [priceMax, setPriceMax] = useState(searchParams.get("priceMax") || "");
  const [availability, setAvailability] = useState(searchParams.get("availability") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "relevance");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  const search = useCallback(async (newPage = 1) => {
    setLoading(true);
    try {
      const params = {
        q: query,
        category: selectedCategory,
        form: selectedForm,
        manufacturer: selectedManufacturer,
        priceMin: priceMin ? Number(priceMin) : undefined,
        priceMax: priceMax ? Number(priceMax) : undefined,
        availability: availability || undefined,
        sort,
        page: newPage,
        limit: 12,
      };
      const response = await mockPatientService.searchMedicines(params);
      setResults(response.data);
      setTotalPages(response.meta.totalPages);
      setTotal(response.meta.total);
      setPage(newPage);
      if (query.trim()) {
        await mockPatientService.addSearchHistory(
          query,
          { category: selectedCategory || undefined, form: selectedForm || undefined, manufacturer: selectedManufacturer || undefined },
          response.meta.total
        );
      }
    } catch (error) {
      console.error("Search error:", error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [query, selectedCategory, selectedForm, selectedManufacturer, priceMin, priceMax, availability, sort]);

  useEffect(() => {
    // Defer the search so the initial synchronous state updates happen outside
    // the effect pass and don't trigger cascading renders.
    const timer = setTimeout(() => search(1), 0);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedForm) params.set("form", selectedForm);
    if (selectedManufacturer) params.set("manufacturer", selectedManufacturer);
    if (priceMin) params.set("priceMin", priceMin);
    if (priceMax) params.set("priceMax", priceMax);
    if (availability) params.set("availability", availability);
    if (sort && sort !== "relevance") params.set("sort", sort);
    router.push(`/patient/medicines?${params.toString()}`);
    search(1);
  };

  const clearFilters = () => {
    setQuery("");
    setSelectedCategory("");
    setSelectedForm("");
    setSelectedManufacturer("");
    setPriceMin("");
    setPriceMax("");
    setAvailability("");
    setSort("relevance");
    router.push("/patient/medicines");
  };

  const hasActiveFilters = selectedCategory || selectedForm || selectedManufacturer || priceMin || priceMax || availability;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">بحث الأدوية</h1>
          <p className="text-sm text-muted-foreground mt-1">
            ابحث بالاسم التجاري، المادة الفعالة، الشركة، أو التركيز
          </p>
        </div>
        <Button variant="outline" onClick={() => setShowFilters(!showFilters)} className="gap-2">
          <Filter className="size-4" />
          فلاتر {hasActiveFilters && <Badge variant="teal" size="sm">نشط</Badge>}
        </Button>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="p-4">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="relative">
              <Search className="absolute start-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن دواء بالاسم، المادة الفعالة، أو الشركة..."
                className="w-full h-12 rounded-lg border-2 border-navy/20 bg-background ps-12 pe-4 text-base outline-none focus:border-navy focus:ring-2 focus:ring-navy/10 placeholder:text-muted-foreground"
                aria-label="البحث عن دواء"
              />
            </div>

            {/* Quick Filters Row */}
            <div className="flex flex-wrap gap-3" role="group" aria-label="فلاتر سريعة">
              <Select
                value={selectedCategory}
                onValueChange={setSelectedCategory}
                placeholder="الفئة الدوائية"
                options={[{ value: "", label: "جميع الفئات" }, ...categoryOptions]}
                className="w-full sm:w-[200px]"
              />
              <Select
                value={selectedForm}
                onValueChange={setSelectedForm}
                placeholder="الشكل الدوائي"
                options={[{ value: "", label: "جميع الأشكال" }, ...formOptions]}
                className="w-full sm:w-[180px]"
              />
              <Select
                value={selectedManufacturer}
                onValueChange={setSelectedManufacturer}
                placeholder="الشركة المصنعة"
                options={[{ value: "", label: "جميع الشركات" }, ...manufacturerOptions.slice(0, 20)]}
                className="w-full sm:w-[200px]"
              />
              <div className="flex gap-2 w-full sm:w-[200px]">
                <Input
                  type="number"
                  placeholder="أقل سعر"
                  value={priceMin}
                  onChange={(e) => setPriceMin(e.target.value)}
                  className="flex-1"
                  inputMode="numeric"
                />
                <Input
                  type="number"
                  placeholder="أعلى سعر"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  className="flex-1"
                  inputMode="numeric"
                />
              </div>
              <Select
                value={availability}
                onValueChange={setAvailability}
                placeholder="التوفر"
                options={[
                  { value: "", label: "الكل" },
                  { value: "in_stock", label: "متوفر" },
                  { value: "low_stock", label: "كمية محدودة" },
                  { value: "out_of_stock", label: "غير متوفر" },
                ]}
                className="w-full sm:w-[160px]"
              />
              <Select
                value={sort}
                onValueChange={setSort}
                placeholder="الترتيب"
                options={[
                  { value: "relevance", label: "الأكثر صلة" },
                  { value: "price", label: "السعر: الأقل أولاً" },
                  { value: "discount", label: "أعلى خصم" },
                  { value: "quantity", label: "أعلى كمية" },
                  { value: "name", label: "الاسم (أ-ي)" },
                ]}
                className="w-full sm:w-[180px]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" className="flex-1 sm:flex-none">
                <Search className="size-4 me-2" />
                بحث
              </Button>
              {(hasActiveFilters || query) && (
                <Button type="button" variant="outline" onClick={clearFilters}>
                  <X className="size-4 me-2" />
                  مسح الفلاتر
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Results Info */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {total > 0 ? `تم العثور على ${n(total)} نتيجة` : "لا توجد نتائج"}
          {page > 1 && <span className="ms-2">— الصفحة {page} من {totalPages}</span>}
        </p>
        {hasActiveFilters && (
          <div className="flex flex-wrap gap-1.5">
            {selectedCategory && (
              <Badge variant="outline" size="sm" onClick={() => { setSelectedCategory(""); search(1); }}>
                الفئة: {categories.find(c => c.id === selectedCategory)?.label} <X className="size-3 ms-1" />
              </Badge>
            )}
            {selectedForm && (
              <Badge variant="outline" size="sm" onClick={() => { setSelectedForm(""); search(1); }}>
                الشكل: {selectedForm} <X className="size-3 ms-1" />
              </Badge>
            )}
            {selectedManufacturer && (
              <Badge variant="outline" size="sm" onClick={() => { setSelectedManufacturer(""); search(1); }}>
                الشركة: {selectedManufacturer} <X className="size-3 ms-1" />
              </Badge>
            )}
            {availability && (
              <Badge variant="outline" size="sm" onClick={() => { setAvailability(""); search(1); }}>
                التوفر: {availability} <X className="size-3 ms-1" />
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <MedicineCardSkeleton key={i} />
          ))}
        </div>
      ) : results.length === 0 ? (
        <EmptyState
          illustration="search"
          title="لا توجد نتائج"
          description={query ? `لم نجد أدوية مطابقة لـ "${query}"` : "ابدأ بالبحث عن دواء باستخدام شريط البحث أعلاه"}
          action={{
            label: "مسح الفلاتر",
            onClick: clearFilters,
            variant: "outline",
          }}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {results.map((result) => (
              <MedicineSearchResultCard key={result.medicine.id} result={result} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <Button
                variant="outline"
                size="sm"
                onClick={() => search(page - 1)}
                disabled={page === 1}
              >
                السابق
              </Button>
              <span className="px-4 text-sm font-medium text-navy">
                صفحة {page} من {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => search(page + 1)}
                disabled={page === totalPages}
              >
                التالي
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function MedicineSearchResultCard({ result }) {
  const { medicine, offers, bestPrice, bestDiscount, maxQuantity, anyAvailable } = result;
  const availableOffers = offers.filter((o) => o.availability !== "out_of_stock");
  const topOffers = availableOffers.slice(0, 3);

  return (
    <Card className="h-full transition-shadow hover:shadow-lg">
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <MedicineThumb id={medicine.id} name={medicine.name} />
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-navy truncate">{medicine.nameAr}</h3>
              {medicine.requiresPrescription && <RxBadge />}
            </div>
            <p className="text-sm text-muted-foreground truncate">{medicine.activeIngredient}</p>
            <p className="text-xs text-muted-foreground/70">{medicine.strength} • {medicine.form} • {medicine.packSize}</p>
            <CategoryBadge category={medicine.category} />
          </div>
        </div>

        <div className="border-t border-border pt-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-navy">
              {bestPrice ? egp(bestPrice) : "—"}
            </span>
            {bestDiscount > 0 && (
              <Badge variant="success" size="sm">
                خصم {bestDiscount}%
              </Badge>
            )}
          </div>

          {topOffers.length > 0 && (
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {topOffers.map((offer) => (
                <Link
                  key={offer.id}
                  href={`/patient/medicines/${medicine.id}/pharmacies`}
                  className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors text-sm"
                >
                  <div className="flex-1 min-w-0 flex items-center gap-2">
                    <StockBadge stock={offer.availability} />
                    <span className="font-medium text-navy truncate">{offer.pharmacy?.name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-bold text-teal">{egp(offer.effectivePrice)}</span>
                    {offer.availability === "low_stock" && (
                      <span className="text-xs text-warning">({offer.availableQuantity} فقط)</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}

          <Link
            href={`/patient/medicines/${medicine.id}`}
            className="block w-full text-center mt-2 py-2 text-sm font-medium text-brand-blue hover:text-brand-blue/80 hover:bg-brand-blue/5 rounded-lg transition-colors"
          >
            عرض التفاصيل والمقارنة الكاملة
          </Link>
        </div>
      </div>
    </Card>
  );
}

function MedicineCardSkeleton() {
  return (
    <Card className="p-4 space-y-3 animate-pulse">
      <div className="flex items-start gap-3">
        <Skeleton className="size-14 rounded-md" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-5 w-24 rounded" />
        </div>
      </div>
      <div className="space-y-2 border-t border-border pt-3">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
    </Card>
  );
}