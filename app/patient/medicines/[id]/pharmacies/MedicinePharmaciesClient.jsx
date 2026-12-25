"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { MapPin, Truck, Clock, Phone, Pill, ChevronLeft, ChevronRight, Filter, X, ArrowUp, ArrowDown, Map, List, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Input, Select } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Badge, StockBadge, CategoryBadge, RxBadge } from "@/components/ui";
import { EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { n, egp } from "@/lib/services/patient";
import { patientService } from "@/lib/services/patient";
import { useUserLocation, formatDistance, calculateDistance } from "@/hooks/useUserLocation";
import { PharmacyMap, PharmacyMapSkeleton } from "@/components/patient/PharmacyMap";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";

export default function MedicinePharmaciesClient({ medicineId: propMedicineId }) {
  const params = useParams();
  const router = useRouter();
  const medicineId = propMedicineId || params.id;

  const [medicine, setMedicine] = useState(null);
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState("price");
  const [filterOpen, setFilterOpen] = useState(false);
  const [availabilityFilter, setAvailabilityFilter] = useState("");
  const [maxDistance, setMaxDistance] = useState("");
  const [showOpenOnly, setShowOpenOnly] = useState(false);
  const [activeTab, setActiveTab] = useState("list"); // "list" | "map"
  const [selectedPharmacyId, setSelectedPharmacyId] = useState(null);

  // User location hook
  const { location: userLocation, loading: locationLoading, requestLocation, error: locationError } = useUserLocation({
    autoRequest: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch medicine details
      const med = await patientService.getMedicineDetails(medicineId);
      if (!med) {
        router.push("/patient/medicines");
        return;
      }
      setMedicine(med.medicine);

      // Search for medicine availability near user location
      if (userLocation) {
        const searchResult = await patientService.searchNearbyMedicines({
          medicineId: parseInt(medicineId),
          lat: userLocation.lat,
          lng: userLocation.lng,
          radiusKm: 50,
          sort: "nearest",
          limit: 50,
        });

        // Map pharmacies with distance
        const pharmaciesWithDistance = searchResult.pharmacies.map((pharmacy) => ({
          ...pharmacy,
          distanceKm: userLocation 
            ? formatDistance(calculateDistance(userLocation.lat, userLocation.lng, pharmacy.latitude, pharmacy.longitude))
            : "—",
          // Map available medicines to offers format
          availableMedicines: pharmacy.availableMedicines.map(avail => ({
            medicineId: avail.medicineId,
            price: avail.price,
            quantity: avail.quantity,
            availability: avail.quantity > 0 ? (avail.quantity < 10 ? "low_stock" : "in_stock") : "out_of_stock",
            effectivePrice: avail.price || 0,
            isDemo: avail.isDemo,
          })),
        }));

        setPharmacies(pharmaciesWithDistance);
      } else {
        // Fallback: get pharmacies without location
        const response = await patientService.searchPharmacies("", {});
        setPharmacies(response.map(p => ({ ...p, distanceKm: "—" })));
      }
    } catch (error) {
      console.error("Error loading pharmacies:", error);
      toast.error("تعذر تحميل الصيدليات");
    } finally {
      setLoading(false);
    }
  }, [medicineId, router, userLocation]);

  // Debounced reload: `loadData` already depends on `userLocation`, so this
  // single effect covers both the initial load and location changes without
  // firing the request twice.
  useEffect(() => {
    const timer = setTimeout(() => loadData(), 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const filteredPharmacies = pharmacies
    .filter(p => {
      if (availabilityFilter) {
        const hasAvailability = p.availableMedicines?.some(m => m.availability === availabilityFilter);
        if (!hasAvailability) return false;
      }
      if (maxDistance && p.distanceKm !== "—" && Number(p.distanceKm.replace(" كم", "")) > Number(maxDistance)) return false;
      if (showOpenOnly && !p.isOpen) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === "price") {
        const priceA = a.availableMedicines?.[0]?.effectivePrice || 0;
        const priceB = b.availableMedicines?.[0]?.effectivePrice || 0;
        return priceA - priceB;
      }
      if (sort === "distance") {
        const distA = a.distanceKm === "—" ? 999 : Number(a.distanceKm.replace(" كم", "").replace(" م", "")) / 1000;
        const distB = b.distanceKm === "—" ? 999 : Number(b.distanceKm.replace(" كم", "").replace(" م", "")) / 1000;
        return distA - distB;
      }
      if (sort === "eta") {
        return (a.etaMin?.[0] || 999) - (b.etaMin?.[0] || 999);
      }
      if (sort === "rating") {
        return (b.rating || 0) - (a.rating || 0);
      }
      return 0;
    });

  const clearFilters = () => {
    setAvailabilityFilter("");
    setMaxDistance("");
    setShowOpenOnly(false);
  };

  const hasActiveFilters = availabilityFilter || maxDistance || showOpenOnly;

  const handlePharmacyClick = (pharmacy) => {
    setSelectedPharmacyId(pharmacy?.id || null);
    if (pharmacy && activeTab === "map") {
      setActiveTab("map");
    }
  };

  if (loading) {
    return <PharmaciesSkeleton />;
  }

  if (!medicine) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <EmptyState
          illustration="pharmacies"
          title="الدواء غير موجود"
          description="لم يتم العثور على هذا الدواء"
          action={{
            label: "العودة للبحث",
            onClick: () => router.push("/patient/medicines"),
            variant: "primary",
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-1">
            <ChevronRight className="size-4" />
            رجوع
          </Button>
          <div>
            <CategoryBadge category={medicine.category} />
            <h1 className="text-xl font-bold text-navy mt-1">{medicine.nameAr}</h1>
            <p className="text-sm text-muted-foreground">{medicine.activeIngredient} • {medicine.strength}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" onClick={() => setFilterOpen(!filterOpen)} className="gap-2">
            <Filter className="size-4" />
            فلاتر {hasActiveFilters && <Badge variant="teal" size="sm">نشط</Badge>}
          </Button>
          <Button variant="outline" onClick={loadData} disabled={loading} className="gap-2">
            <RefreshCw className="size-4" />
            تحديث
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      {filterOpen && (
        <Card>
          <CardContent className="p-4">
            <form className="flex flex-wrap gap-4 items-end">
              <Select
                value={availabilityFilter}
                onValueChange={setAvailabilityFilter}
                placeholder="حالة التوفر"
                options={[
                  { value: "", label: "الكل" },
                  { value: "in_stock", label: "متوفر" },
                  { value: "low_stock", label: "كمية محدودة" },
                  { value: "out_of_stock", label: "غير متوفر" },
                ]}
                className="w-full sm:w-[180px]"
              />
              <Input
                type="number"
                placeholder="أقصى مسافة (كم)"
                value={maxDistance}
                onChange={e => setMaxDistance(e.target.value)}
                className="w-full sm:w-[160px]"
                inputMode="numeric"
              />
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="open-only"
                  checked={showOpenOnly}
                  onChange={e => setShowOpenOnly(e.target.checked)}
                  className="rounded border-border text-brand-blue focus:ring-brand-blue"
                />
                <label htmlFor="open-only" className="text-sm font-medium text-navy cursor-pointer">
                  الصيدليات المفتوحة فقط
                </label>
              </div>
              <Select
                value={sort}
                onValueChange={setSort}
                placeholder="ترتيب حسب"
                options={[
                  { value: "price", label: "السعر: الأقل أولاً" },
                  { value: "distance", label: "الأقرب مسافة" },
                  { value: "eta", label: "أسرع توصيل" },
                  { value: "rating", label: "أعلى تقييم" },
                ]}
                className="w-full sm:w-[180px]"
              />
              {(hasActiveFilters) && (
                <Button type="button" variant="outline" onClick={clearFilters} className="gap-2">
                  <X className="size-4" />
                  مسح الفلاتر
                </Button>
              )}
            </form>
          </CardContent>
        </Card>
      )}

      {/* Location Status */}
      <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
        <MapPin className="size-5 text-teal" />
        <div className="flex-1">
          <p className="text-sm font-medium text-navy">
            {userLocation 
              ? `موقعك محدد — عرض الصيدليات في نطاق 50 كم`
              : "اضغط على \"تحديد موقعي\" لعرض المسافات والاتجاهات"
            }
          </p>
          <p className="text-xs text-muted-foreground">
            {userLocation 
              ? `دقة الموقع: ~${Math.round(userLocation.accuracy || 0)}م`
              : locationError 
                ? "تعذر تحديد الموقع تلقائياً"
                : locationLoading 
                  ? "جاري تحديد موقعك..." 
                  : "الموقع غير محدد"
            }
          </p>
        </div>
        {!userLocation && (
          <Button variant="outline" size="sm" onClick={requestLocation} disabled={locationLoading} className="gap-2">
            <MapPin className="size-3.5" />
            {locationLoading ? "جاري..." : "تحديد موقعي"}
          </Button>
        )}
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {filteredPharmacies.length} صيدلية {filteredPharmacies.length !== pharmacies.length ? `من ${pharmacies.length}` : ""}
          {userLocation && filteredPharmacies.length > 0 && (
            <span className="ms-2 text-teal">
              (الأقرب: {filteredPharmacies[0]?.distanceKm})
            </span>
          )}
        </p>
      </div>

      {/* Tab Switch: List / Map */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="list">
            <List className="size-4 me-2" />
            قائمة
          </TabsTrigger>
          <TabsTrigger value="map">
            <Map className="size-4 me-2" />
            خريطة
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="mt-4">
          {filteredPharmacies.length === 0 ? (
            <EmptyState
              illustration="pharmacies"
              title="لا توجد صيدليات مطابقة"
              description="جرب تعديل الفلاتر أو ابحث عن دواء بديل"
              action={{
                label: "مسح الفلاتر",
                onClick: clearFilters,
                variant: "outline",
              }}
            />
          ) : (
            <div className="space-y-4">
              {filteredPharmacies.map((pharmacy, index) => (
                <PharmacyCardForMedicine 
                  key={pharmacy.id} 
                  pharmacy={pharmacy} 
                  medicine={medicine} 
                  rank={index + 1}
                  onClick={() => handlePharmacyClick(pharmacy)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="map" className="mt-4">
          <div className="h-[600px]">
            <PharmacyMap
              pharmacies={filteredPharmacies}
              userLocation={userLocation}
              onUserLocationChange={requestLocation}
              selectedPharmacyId={selectedPharmacyId}
              onPharmacyClick={handlePharmacyClick}
              height="100%"
              showPharmacyList={false}
            />
          </div>
          
          {/* Selected pharmacy info bar */}
          {selectedPharmacyId && (
            <div className="mt-4 p-4 bg-card border border-border rounded-xl">
              {(() => {
                const pharmacy = filteredPharmacies.find(p => String(p.id) === String(selectedPharmacyId));
                if (!pharmacy) return null;
                const medOffer = pharmacy.availableMedicines?.find(m => m.medicineId === parseInt(medicineId));
                return (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
                        <MapPin className="size-6" />
                      </span>
                      <div>
                        <h4 className="font-bold text-navy">{pharmacy.name}</h4>
                        <p className="text-sm text-muted-foreground">{pharmacy.area} — {pharmacy.city}</p>
                        {medOffer && (
                          <p className="text-sm text-teal font-medium mt-1">
                            السعر: {egp(medOffer.effectivePrice)} • {medOffer.availability === "in_stock" ? "متوفر" : medOffer.availability === "low_stock" ? "كمية محدودة" : "غير متوفر"}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" asChild>
                        <Link href={`/patient/pharmacies/${pharmacy.id}`}>عرض التفاصيل</Link>
                      </Button>
                      <Button variant="primary" asChild>
                        <a href={`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`} target="_blank" rel="noopener noreferrer">
                          <MapPin className="size-3.5 me-1" />
                          الاتجاهات
                        </a>
                      </Button>
                      <Button variant="ghost" onClick={() => setSelectedPharmacyId(null)}>
                        إغلاق
                      </Button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Pharmacy card adapted for medicine search results
function PharmacyCardForMedicine({ pharmacy, medicine, rank, onClick }) {
  const medOffer = pharmacy.availableMedicines?.find(m => m.medicineId === parseInt(medicine.id));
  const price = medOffer?.effectivePrice || 0;
  const availability = medOffer?.availability || "out_of_stock";
  const quantity = medOffer?.quantity || 0;

  const isBest = rank === 1;

  return (
    <div className="relative">
      <div className="flex flex-col md:flex-row md:items-center gap-4 p-4 surface transition-all hover:shadow-lg">
        {/* Rank & Pharmacy Info */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <div className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-white bg-muted">
            {rank}
          </div>
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-navy">{pharmacy.name}</span>
              {isBest && <Badge variant="success" size="sm">أفضل سعر</Badge>}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><span className="size-3">📍</span>{pharmacy.area}</span>
              <span className="flex items-center gap-1"><span className="size-3">📍</span>{pharmacy.distanceKm}</span>
              <span className="flex items-center gap-1"><span className="size-3">🚚</span>توصيل: {pharmacy.deliveryFee} ج.م</span>
              <span className="flex items-center gap-1"><span className="size-3">⏱</span>{pharmacy.etaMin?.[0]}-{pharmacy.etaMin?.[1]} دقيقة</span>
              <span className="flex items-center gap-1"><span className="size-3">🕐</span>{pharmacy.workingHours}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={onClick} className="gap-1.5">
                <MapPin className="size-3.5" />
                على الخريطة
              </Button>
              <a href={`tel:${pharmacy.phone}`} className="inline-flex items-center gap-1.5 px-2 py-1.5 text-sm font-medium rounded-md border bg-card text-navy hover:bg-muted">
                <span>📞</span> اتصل
              </a>
            </div>
          </div>

          {/* Price & Action */}
          <div className="flex flex-col md:items-end md:flex-row md:justify-between gap-4 w-full md:w-auto">
            <div className="text-center md:text-end">
              <div className="flex items-center justify-center md:justify-end gap-2 mb-2">
                <span className="text-2xl font-bold text-teal">{egp(price)}</span>
              </div>
              <StockBadge stock={availability} />
              {availability === "low_stock" && (
                <p className="text-xs text-warning mt-1">({quantity} علبة فقط)</p>
              )}
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/patient/pharmacies/${pharmacy.id}`}>
                  تفاصيل الصيدلية
                </Link>
              </Button>
              <Button variant="primary" size="sm" disabled={availability === "out_of_stock"} asChild>
                <Link href={`/patient/medicines/${medicine.id}?addToCart=${pharmacy.id}&medicine=${medicine.id}`}>
                  <Pill className="size-3.5 me-1" />
                  أضف للسلة
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PharmaciesSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="p-4 space-y-2">
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-5 w-1/3 bg-muted rounded" />
              <div className="h-4 w-1/2 bg-muted rounded" />
              <div className="h-3 w-3/4 bg-muted rounded" />
            </div>
          </div>
          <div className="h-12 w-32 bg-muted rounded" />
        </div>
      ))}
    </div>
  );
}