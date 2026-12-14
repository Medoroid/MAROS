"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Trash2, Bell, BellOff, Tag, MapPin, Pill, Search, Filter, X, Grid, List } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Select } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Badge, StockBadge, RxBadge, CategoryBadge } from "@/components/ui";
import { MedicineThumb } from "@/components/maros";
import { EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { n, egp } from "@/lib/data";
import { mockPatientService } from "@/services/mock/patient.service";
import { getMedicine, getPharmacyOffersForMedicine } from "@/data/mock";

const categories = [
  { id: "pain", label: "مسكنات" },
  { id: "cold", label: "برد" },
  { id: "stomach", label: "معدة" },
  { id: "heart", label: "قلب" },
  { id: "antibiotic", label: "مضادات" },
  { id: "vitamins", label: "فيتامينات" },
  { id: "mental", label: "نفسية" },
  { id: "diabetes", label: "سكري" },
  { id: "dermatology", label: "جلدية" },
  { id: "eye", label: "عيون" },
  { id: "respiratory", label: "تنفسي" },
];

export default function SavedMedicinesClient() {
  const router = useRouter();
  const [savedMeds, setSavedMeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("grid");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const loadSavedMeds = async () => {
    setLoading(true);
    try {
      const saved = await mockPatientService.getSavedMedicines();
      setSavedMeds(saved);
    } catch (error) {
      console.error("Error loading saved medicines:", error);
      toast.error("فشل تحميل الأدوية المحفوظة");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => loadSavedMeds(), 0);
    return () => clearTimeout(timer);
  }, []);

  const removeSaved = async (medicineId) => {
    try {
      await mockPatientService.unsaveMedicine(medicineId);
      setSavedMeds(prev => prev.filter(s => s.medicineId !== medicineId));
      toast.success("تم إزالة الدواء من المحفوظات");
    } catch (error) {
      toast.error(error.message);
    }
  };

  const togglePriceAlert = async (medicineId, currentAlert) => {
    try {
      await mockPatientService.updateSavedMedicine(medicineId, { priceAlert: !currentAlert });
      toast.success(currentAlert ? "تم تعطيل تنبيه السعر" : "تم تفعيل تنبيه السعر");
      setSavedMeds(prev => prev.map(s => 
        s.medicineId === medicineId ? { ...s, priceAlert: !currentAlert } : s
      ));
    } catch (error) {
      toast.error(error.message);
    }
  };

  const filteredMeds = savedMeds
    .filter(s => {
      if (selectedCategory && s.medicine?.category !== selectedCategory) return false;
      if (searchQuery) {
        const med = s.medicine;
        const q = searchQuery.toLowerCase();
        return med?.nameAr?.toLowerCase().includes(q) || 
               med?.name?.toLowerCase().includes(q) || 
               med?.activeIngredient?.toLowerCase().includes(q);
      }
      return true;
    });

  if (loading) {
    return <SavedMedicinesSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy">أدوائي المحفوظة</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {savedMeds.length} دواء محفوظ {filteredMeds.length !== savedMeds.length && `— ${filteredMeds.length} بعد التصفية`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")} className="gap-2">
            {viewMode === "grid" ? <List className="size-4" /> : <Grid className="size-4" />}
            {viewMode === "grid" ? "قائمة" : "شبكة"}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="search"
                placeholder="بحث في المحفوظات..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-10 rounded-lg border bg-background ps-10 pe-3 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/10"
              />
            </div>
            <Select
              value={selectedCategory}
              onValueChange={setSelectedCategory}
              placeholder="تصفية حسب الفئة"
              options={[{ value: "", label: "جميع الفئات" }, ...categories]}
              className="w-full sm:w-[180px]"
            />
            {(selectedCategory || searchQuery) && (
              <Button type="button" variant="outline" onClick={() => { setSelectedCategory(""); setSearchQuery(""); }} className="gap-2">
                <X className="size-4" />
                مسح الفلاتر
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Saved Medicines */}
      {filteredMeds.length === 0 ? (
        <EmptyState
          illustration="favorites"
          title={savedMeds.length === 0 ? "لا توجد أدوية محفوظة" : "لا توجد نتائج مطابقة"}
          description={savedMeds.length === 0 
            ? "ابدأ بحفظ أدويتك المفضلة للوصول السريع إليها وتفعيل تنبيهات الأسعار."
            : "جرب تعديل الفلاتر أو البحث بكلمات مختلفة"}
          action={{
            label: savedMeds.length === 0 ? "ابحث عن أدوية" : "مسح الفلاتر",
            onClick: () => { setSelectedCategory(""); setSearchQuery(""); router.push("/patient/medicines"); },
            variant: "primary",
          }}
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredMeds.map((saved) => (
            <SavedMedicineCard key={saved.medicineId} saved={saved} onRemove={removeSaved} onToggleAlert={togglePriceAlert} />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMeds.map((saved) => (
            <SavedMedicineListItem key={saved.medicineId} saved={saved} onRemove={removeSaved} onToggleAlert={togglePriceAlert} />
          ))}
        </div>
      )}
    </div>
  );
}

function SavedMedicineCard({ saved, onRemove, onToggleAlert }) {
  const medicine = saved.medicine || getMedicine(saved.medicineId);
  if (!medicine) return null;

  const offers = getPharmacyOffersForMedicine(medicine.id);
  const availableOffers = offers.filter(o => o.availability !== "out_of_stock");
  const bestPrice = availableOffers.length > 0 ? Math.min(...availableOffers.map(o => o.effectivePrice)) : null;
  const bestDiscount = offers.length > 0 ? Math.max(0, ...offers.map(o => o.discountPercentage || 0)) : 0;

  return (
    <Card className="h-full transition-shadow hover:shadow-lg">
      <div className="relative p-4 space-y-3">
        <div className="absolute top-3 end-3 flex flex-col gap-1">
          <Button variant="ghost" size="icon" onClick={() => onToggleAlert(saved.medicineId, saved.priceAlert)} className={cn(saved.priceAlert ? "text-warning" : "text-muted-foreground")}>
            {saved.priceAlert ? <Bell className="size-4" /> : <BellOff className="size-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onRemove(medicine.id)} className="text-destructive hover:text-destructive/80">
            <Trash2 className="size-4" />
          </Button>
        </div>

        <div className="flex items-start gap-3">
          <MedicineThumb id={medicine.id} />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-navy truncate">{medicine.nameAr}</h3>
              {medicine.requiresPrescription && <RxBadge />}
            </div>
            <p className="text-sm text-muted-foreground truncate">{medicine.activeIngredient}</p>
            <p className="text-xs text-muted-foreground/70">{medicine.strength} • {medicine.form}</p>
            <div className="flex items-center gap-2 flex-wrap">
              <CategoryBadge category={medicine.category} />
              {bestPrice && <span className="text-sm font-bold text-teal">{egp(bestPrice)}</span>}
              {bestDiscount > 0 && <Badge variant="warning" size="sm">خصم {bestDiscount}%</Badge>}
            </div>
          </div>
        </div>

        <Button asChild variant="outline" className="w-full mt-2" size="sm">
          <Link href={`/patient/medicines/${medicine.id}`}>
            عرض التفاصيل والأسعار
          </Link>
        </Button>
      </div>
    </Card>
  );
}

function SavedMedicineListItem({ saved, onRemove, onToggleAlert }) {
  const medicine = saved.medicine || getMedicine(saved.medicineId);
  if (!medicine) return null;

  const offers = getPharmacyOffersForMedicine(medicine.id);
  const availableOffers = offers.filter(o => o.availability !== "out_of_stock");
  const bestPrice = availableOffers.length > 0 ? Math.min(...availableOffers.map(o => o.effectivePrice)) : null;

  return (
    <Card className="p-3">
      <div className="flex items-center gap-4">
        <div className="relative flex flex-col gap-1">
          <Button variant="ghost" size="icon" onClick={() => onToggleAlert(saved.medicineId, saved.priceAlert)} className={cn(saved.priceAlert ? "text-warning" : "text-muted-foreground")}>
            {saved.priceAlert ? <Bell className="size-4" /> : <BellOff className="size-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onRemove(medicine.id)} className="text-destructive">
            <Trash2 className="size-4" />
          </Button>
        </div>
        <MedicineThumb id={medicine.id} />
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-navy truncate">{medicine.nameAr}</h3>
            {medicine.requiresPrescription && <RxBadge />}
            {saved.priceAlert && <Badge variant="warning" size="sm">تنبيه سعر</Badge>}
          </div>
          <p className="text-sm text-muted-foreground truncate">{medicine.activeIngredient} • {medicine.strength}</p>
          <div className="flex items-center gap-2">
            <CategoryBadge category={medicine.category} />
            {bestPrice && <span className="font-bold text-teal">{egp(bestPrice)}</span>}
          </div>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href={`/patient/medicines/${medicine.id}`}>تفاصيل</Link>
        </Button>
      </div>
    </Card>
  );
}

function SavedMedicinesSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-3">
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="h-10 w-40" />
          </div>
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <Skeleton className="size-14 rounded-md" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-5 w-24 rounded" />
              </div>
            </div>
            <Skeleton className="h-10 w-full" />
          </Card>
        ))}
      </div>
    </div>
  );
}