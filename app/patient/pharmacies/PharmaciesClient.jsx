"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Building2, Clock, MapPin, Search, Star, Truck, Map, List, Filter } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Card, CardContent } from "@/components/ui";
import { Badge, EmptyState, Skeleton, Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";
import { egp } from "@/lib/data";
import { patientService } from "@/lib/services/patient";
import { useUserLocation, formatDistance } from "@/hooks/useUserLocation";
import { PharmacyMap, PharmacyMapSkeleton } from "@/components/patient/PharmacyMap";

export default function PharmaciesClient() {
  const [pharmacies, setPharmacies] = useState([]);
  const [query, setQuery] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [cityFilter, setCityFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("list"); // "list" | "map"
  const [selectedPharmacyId, setSelectedPharmacyId] = useState(null);

  // User location hook
  const { location: userLocation, loading: locationLoading, requestLocation, error: locationError } = useUserLocation({
    autoRequest: true,
  });

  const loadPharmacies = useCallback(async () => {
    setLoading(true);
    try {
      // Use backend API with user location if available
      const params = {};
      if (userLocation) {
        params.lat = userLocation.lat;
        params.lng = userLocation.lng;
        params.radiusKm = 50;
        params.sort = "nearest";
      }
      if (cityFilter) {
        params.city = cityFilter;
      }
      
      const response = await patientService.searchPharmacies(query, { 
        area: cityFilter,
        lat: userLocation?.lat,
        lng: userLocation?.lng,
      });
      
      // Add distance calculation for each pharmacy
      const pharmaciesWithDistance = response.map((pharmacy) => ({
        ...pharmacy,
        distanceKm: userLocation && pharmacy.lat && pharmacy.lng 
          ? formatDistance(
              calculateDistance(userLocation.lat, userLocation.lng, pharmacy.lat, pharmacy.lng)
            )
          : "—",
      }));
      
      setPharmacies(pharmaciesWithDistance);
    } catch (error) {
      console.error("Failed to load pharmacies:", error);
      toast.error("تعذر تحميل الصيدليات");
      setPharmacies([]);
    } finally {
      setLoading(false);
    }
  }, [query, cityFilter, userLocation]);

  // Debounced reload: also re-runs automatically whenever `loadPharmacies`
  // identity changes (query / city filter / user location), so a separate
  // "reload on location change" effect would only duplicate the request.
  useEffect(() => {
    const timer = setTimeout(() => loadPharmacies(), 0);
    return () => clearTimeout(timer);
  }, [loadPharmacies]);

  const filtered = pharmacies.filter((pharmacy) => {
    if (openOnly && !pharmacy.isOpen) return false;
    const value = query.trim().toLowerCase();
    if (!value) return true;
    return `${pharmacy.name} ${pharmacy.area} ${pharmacy.city}`.toLowerCase().includes(value);
  });

  const handlePharmacyClick = (pharmacy) => {
    setSelectedPharmacyId(pharmacy?.id || null);
    if (pharmacy && activeTab === "map") {
      setActiveTab("map"); // Keep on map tab
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PharmacyMapSkeleton height="500px" />
        <div className="space-y-4">
          <Skeleton className="h-9 w-52" />
          <div className="grid gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-48" />)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold text-navy">الصيدليات</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {userLocation 
                ? `عرض الصيدليات القريبة من موقعك (نطاق ${Math.round(50)} كم)`
                : "اضغط على زر تحديد الموقع لعرض الصيدليات القريبة منك"
              }
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={requestLocation} disabled={locationLoading} className="gap-2">
              <MapPin className="size-4" />
              {locationLoading ? "جاري التحديد..." : "تحديد موقعي"}
            </Button>
            {locationError && (
              <Badge variant="destructive" className="text-xs">
                تعذر تحديد الموقع
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input 
            value={query} 
            onChange={(event) => setQuery(event.target.value)} 
            placeholder="ابحث بالاسم أو المنطقة" 
            className="h-10 w-full rounded-lg border bg-background ps-9 pe-3 text-sm outline-none focus:border-teal" 
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Filter className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="h-10 rounded-lg border bg-background ps-9 pe-8 text-sm outline-none focus:border-teal appearance-none"
            >
              <option value="">كل المدن</option>
              <option value="القاهرة">القاهرة</option>
              <option value="الجيزة">الجيزة</option>
              <option value="الإسكندرية">الإسكندرية</option>
              <option value="القليوبية">القليوبية</option>
              <option value="المنوفية">المنوفية</option>
            </select>
          </div>
          
          <label className="flex items-center gap-2 text-sm font-semibold text-navy">
            <input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.target.checked)} className="accent-teal" />
            المفتوحة الآن فقط
          </label>
        </div>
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
          {filtered.length === 0 ? (
            <EmptyState
              illustration="pharmacies"
              title="لا توجد صيدليات مطابقة"
              description="جرّب البحث باسم منطقة أخرى أو ألغِ فلتر الصيدليات المفتوحة."
              action={{ label: "مسح الفلاتر", onClick: () => { setQuery(""); setOpenOnly(false); setCityFilter(""); }, variant: "primary" }}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((pharmacy) => (
                <Card key={pharmacy.id} className="h-full">
                  <CardContent className="flex h-full flex-col gap-4 p-5">
                    <div className="flex items-start gap-3">
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
                        <Building2 className="size-6" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link href={`/patient/pharmacies/${pharmacy.id}`} className="font-bold text-navy hover:text-teal">{pharmacy.name}</Link>
                        <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="size-3.5" /> {pharmacy.area} — {pharmacy.city}
                        </p>
                      </div>
                      <Badge variant={pharmacy.isOpen ? "success" : "destructive"} size="sm">
                        {pharmacy.isOpen ? "مفتوح" : "مغلق"}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Star className="size-3.5 text-warning" /> {pharmacy.rating?.toFixed(1) || "4.5"}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="size-3.5" /> {pharmacy.distanceKm}
                      </span>
                      <span className="flex items-center gap-1">
                        <Truck className="size-3.5" /> {egp(pharmacy.deliveryFee)} توصيل
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="size-3.5" /> {pharmacy.etaMin?.[0]}-{pharmacy.etaMin?.[1]} د
                      </span>
                    </div>
                    <div className="flex gap-2 mt-auto">
                      <Button variant="outline" className="flex-1" asChild>
                        <Link href={`/patient/pharmacies/${pharmacy.id}`}>عرض التفاصيل</Link>
                      </Button>
                      <Button variant="primary" className="flex-1" onClick={() => handlePharmacyClick(pharmacy)}>
                        <MapPin className="size-3.5 me-1" />
                        على الخريطة
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="map" className="mt-4">
          <div className="h-[600px]">
            <PharmacyMap
              pharmacies={filtered}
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
                const pharmacy = filtered.find(p => String(p.id) === String(selectedPharmacyId));
                if (!pharmacy) return null;
                return (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
                        <Building2 className="size-6" />
                      </span>
                      <div>
                        <h4 className="font-bold text-navy">{pharmacy.name}</h4>
                        <p className="text-sm text-muted-foreground">{pharmacy.area} — {pharmacy.city}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" asChild>
                        <Link href={`/patient/pharmacies/${pharmacy.id}`}>عرض التفاصيل</Link>
                      </Button>
                      <Button variant="primary" asChild>
                        <a href={`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.lat},${pharmacy.lng}`} target="_blank" rel="noopener noreferrer">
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

// Haversine distance calculation
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}