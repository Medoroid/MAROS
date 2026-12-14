"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { MapPin, Truck, Clock, Phone, Pill, Star, Heart, Mail, ChevronLeft, ChevronRight, Share2, Navigation, Map, List, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Badge, StockBadge, RxBadge } from "@/components/ui";
import { EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { n, egp } from "@/lib/data";
import { patientService } from "@/lib/services/patient";
import { useUserLocation, formatDistance, calculateDistance } from "@/hooks/useUserLocation";
import { PharmacyMap, PharmacyMapSkeleton } from "@/components/patient/PharmacyMap";

export default function PharmacyDetailsClient({ pharmacyId: propPharmacyId }) {
  const params = useParams();
  const router = useRouter();
  const pharmacyId = propPharmacyId || params.id;

  const [pharmacy, setPharmacy] = useState(null);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("medicines");
  const [isFavorite, setIsFavorite] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return JSON.parse(localStorage.getItem("maros-patient-pharmacy-favorites") || "[]").includes(pharmacyId);
    } catch {
      return false;
    }
  });

  // User location for distance calculation and map
  const { location: userLocation, requestLocation } = useUserLocation({ autoRequest: true });

  const loadPharmacyDetails = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch pharmacy details from backend
      const ph = await patientService.getPharmacyDetails(pharmacyId);
      if (!ph) {
        router.push("/patient/pharmacies");
        return;
      }
      
      // Add distance if user location available
      const pharmacyWithDistance = {
        ...ph.pharmacy,
        distanceKm: userLocation && ph.pharmacy.lat && ph.pharmacy.lng
          ? formatDistance(calculateDistance(userLocation.lat, userLocation.lng, ph.pharmacy.lat, ph.pharmacy.lng))
          : "—",
      };
      
      setPharmacy(pharmacyWithDistance);
      setOffers(ph.offers || []);
    } catch (error) {
      console.error("Error loading pharmacy:", error);
      toast.error("تعذر تحميل بيانات الصيدلية");
      router.push("/patient/pharmacies");
    } finally {
      setLoading(false);
    }
  }, [pharmacyId, router, userLocation]);

  useEffect(() => {
    const timer = setTimeout(() => loadPharmacyDetails(), 0);
    return () => clearTimeout(timer);
  }, [loadPharmacyDetails]);

  // Reload when user location changes
  useEffect(() => {
    if (userLocation && pharmacy) {
      loadPharmacyDetails();
    }
  }, [userLocation, loadPharmacyDetails, pharmacy]);

  const toggleFavorite = () => {
    try {
      const saved = JSON.parse(localStorage.getItem("maros-patient-pharmacy-favorites") || "[]");
      const next = saved.includes(pharmacyId)
        ? saved.filter((id) => id !== pharmacyId)
        : [...saved, pharmacyId];
      localStorage.setItem("maros-patient-pharmacy-favorites", JSON.stringify(next));
      setIsFavorite(next.includes(pharmacyId));
      toast.success(next.includes(pharmacyId) ? "تم حفظ الصيدلية" : "تمت إزالة الصيدلية من المحفوظات");
    } catch {
      toast.error("تعذر حفظ الصيدلية");
    }
  };

  const sharePharmacy = async () => {
    try {
      const url = window.location.href;
      if (navigator.share) await navigator.share({ title: pharmacy?.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("تم نسخ رابط الصيدلية");
      }
    } catch {
      toast.error("تعذرت المشاركة");
    }
  };

  const openDirections = () => {
    if (!pharmacy?.lat || !pharmacy?.lng) return;
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.lat},${pharmacy.lng}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  if (loading) {
    return <PharmacyDetailsSkeleton />;
  }

  if (!pharmacy) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <EmptyState
          illustration="pharmacies"
          title="الصيدلية غير موجودة"
          description="لم يتم العثور على هذه الصيدلية"
          action={{
            label: "العودة للصيدليات",
            onClick: () => router.push("/patient/pharmacies"),
            variant: "primary",
          }}
        />
      </div>
    );
  }

  const availableOffers = offers.filter(o => o.availability !== "out_of_stock");
  const lowStockOffers = offers.filter(o => o.availability === "low_stock");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-1">
            <ChevronRight className="size-4" />
            رجوع
          </Button>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-navy">{pharmacy.name}</h1>
            <p className="text-sm text-muted-foreground">{pharmacy.area}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
          <Button variant="outline" onClick={sharePharmacy} className="gap-2">
            <Share2 className="size-4" />
            مشاركة
          </Button>
          <Button variant={isFavorite ? "destructive" : "outline"} onClick={toggleFavorite} className="gap-2">
            {isFavorite ? <Heart className="size-4 fill-current" /> : <Heart className="size-4" />}
            {isFavorite ? "محفوظة" : "حفظ"}
          </Button>
          <Button variant="outline" onClick={openDirections} className="gap-2">
            <Navigation className="size-4" />
            الاتجاهات
          </Button>
          <Button variant="outline" onClick={loadPharmacyDetails} disabled={loading} className="gap-2">
            <RefreshCw className="size-4" />
            تحديث
          </Button>
        </div>
      </div>

      {/* Pharmacy Hero Card with Map */}
      <Card className="border-navy/20 overflow-hidden">
        <div className="relative h-48 md:h-64 bg-gradient-to-br from-navy/10 to-teal/10">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-6xl">🏥</div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-navy/90 to-transparent text-white">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-bold text-lg">{pharmacy.name}</span>
              <Badge variant={pharmacy.isOpen ? "success" : "destructive"} size="sm">
                {pharmacy.isOpen ? "مفتوح الآن" : "مغلق"}
              </Badge>
              <span className="flex items-center gap-1"><Star className="size-3" />{pharmacy.rating?.toFixed(1) || "4.5"}</span>
              <span className="flex items-center gap-1"><MapPin className="size-3" />{pharmacy.distanceKm}</span>
            </div>
          </div>
        </div>
        <CardContent className="p-6 space-y-6">
          {/* Info Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <InfoCard icon={MapPin} label="العنوان" value={pharmacy.address || pharmacy.area} />
            <InfoCard icon={Phone} label="الهاتف" value={pharmacy.phone} isLink={true} link={`tel:${pharmacy.phone}`} />
            <InfoCard icon={Clock} label="ساعات العمل" value={pharmacy.workingHours} />
            <InfoCard icon={Truck} label="التوصيل" value={`${pharmacy.deliveryFee} ج.م • ${pharmacy.etaMin?.[0]}-${pharmacy.etaMin?.[1]} د`} />
          </div>

          {/* Map Section */}
          <div className="border-t border-border pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Map className="size-5 text-teal" />
                <h3 className="text-lg font-semibold text-navy">الموقع على الخريطة</h3>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={openDirections} className="gap-2">
                  <Navigation className="size-3.5" />
                  الاتجاهات
                </Button>
                <Button variant="outline" size="sm" onClick={requestLocation} className="gap-2">
                  <MapPin className="size-3.5" />
                  موقعي
                </Button>
              </div>
            </div>
            <div className="h-[350px] rounded-xl overflow-hidden border border-border">
              <PharmacyMap
                pharmacies={[pharmacy]}
                userLocation={userLocation}
                onUserLocationChange={requestLocation}
                selectedPharmacyId={pharmacy.id}
                height="100%"
                showUserLocation={true}
                interactive={true}
              />
            </div>
          </div>

          {/* Tabs */}
          <div className="border-t border-border pt-6">
            <div className="flex flex-wrap gap-1 mb-4" role="tablist">
              {[
                { id: "medicines", label: "الأدوية المتوفرة", count: availableOffers.length },
                { id: "low-stock", label: "كمية محدودة", count: lowStockOffers.length },
                { id: "info", label: "معلومات الصيدلية", count: null },
              ].map(tab => (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                    activeTab === tab.id
                      ? "bg-navy text-white"
                      : "text-muted-foreground hover:bg-muted"
                  )}
                >
                  {tab.label}
                  {tab.count !== null && <span className="ms-2 bg-white/20 px-2 py-0.5 rounded-full text-xs">{n(tab.count)}</span>}
                </button>
              ))}
            </div>

            {activeTab === "medicines" && (
              <MedicinesTab offers={availableOffers} pharmacy={pharmacy} />
            )}
            {activeTab === "low-stock" && (
              <MedicinesTab offers={lowStockOffers} pharmacy={pharmacy} />
            )}
            {activeTab === "info" && (
              <InfoTab pharmacy={pharmacy} />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function InfoCard({ icon: Icon, label, value, isLink, link }) {
  return (
    <div className="p-4 bg-muted/50 rounded-xl">
      <Icon className="size-5 text-teal mb-2" />
      <p className="text-xs text-muted-foreground">{label}</p>
      {isLink ? (
        <a href={link} className="font-medium text-navy text-sm hover:underline">{value}</a>
      ) : (
        <p className="font-medium text-navy text-sm">{value}</p>
      )}
    </div>
  );
}

function MedicinesTab({ offers, pharmacy }) {
  if (offers.length === 0) {
    return (
      <EmptyState
        illustration="medicines"
        title="لا توجد أدوية متاحة"
        description="هذه الصيدلية ليس لديها أدوية متوفرة حالياً في هذه الفئة"
      />
    );
  }

  return (
    <div className="space-y-3 max-h-96 overflow-y-auto">
      {offers.map((offer) => (
        <Link
          key={offer.id}
          href={`/patient/medicines/${offer.medicineId}`}
          className="flex items-center gap-4 p-3 surface hover:shadow-md transition-shadow rounded-xl"
        >
          <div className="size-12 rounded-lg bg-muted/50 flex items-center justify-center flex-shrink-0">
            <Pill className="size-6 text-teal" />
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-navy truncate">{offer.medicine?.nameAr || offer.medicineId}</span>
              {offer.medicine?.requiresPrescription && <RxBadge />}
            </div>
            <p className="text-sm text-muted-foreground truncate">{offer.medicine?.activeIngredient}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{offer.medicine?.strength}</span>
              <span>•</span>
              <span>{offer.medicine?.form}</span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="text-lg font-bold text-teal">{egp(offer.effectivePrice)}</span>
            <StockBadge stock={offer.availability} />
          </div>
        </Link>
      ))}
    </div>
  );
}

function InfoTab({ pharmacy }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="size-5" />
            الموقع والتواصل
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <InfoRow label="العنوان الكامل" value={pharmacy.address || pharmacy.area} icon={MapPin} />
          <InfoRow label="الهاتف" value={pharmacy.phone} icon={Phone} isLink link={`tel:${pharmacy.phone}`} />
          <InfoRow label="البريد الإلكتروني" value={pharmacy.email} icon={Mail} />
          <InfoRow label="ساعات العمل" value={pharmacy.workingHours} icon={Clock} />
          <InfoRow label="منطقة التوصيل" value={`${pharmacy.distanceKm}`} icon={MapPin} />
          <InfoRow label="رسوم التوصيل" value={`${pharmacy.deliveryFee} ج.م`} icon={Truck} />
          <InfoRow label="وقت التوصيل المتوقع" value={`${pharmacy.etaMin?.[0]}-${pharmacy.etaMin?.[1]} دقيقة`} icon={Clock} />
          {pharmacy.lat && pharmacy.lng && (
            <InfoRow 
              label="الإحداثيات" 
              value={`${pharmacy.lat.toFixed(6)}, ${pharmacy.lng.toFixed(6)}`} 
              icon={MapPin} 
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Truck className="size-5" />
            خدمة التوصيل
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            تتوفر خدمة التوصيل للمنازل في نطاق {pharmacy.distanceKm} من الصيدلية.
            رسوم التوصيل: <span className="font-bold text-navy">{pharmacy.deliveryFee} ج.م</span>
            وقت التوصيل المتوقع: <span className="font-bold text-navy">{pharmacy.etaMin?.[0]}-${pharmacy.etaMin?.[1]} دقيقة</span>
          </p>
          <p className="text-sm text-muted-foreground">
            ساعات العمل: <span className="font-bold text-navy">{pharmacy.workingHours}</span>
          </p>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link href={`tel:${pharmacy.phone}`}>
                <Phone className="size-4 me-1" />
                اتصل للطلب
              </Link>
            </Button>
            <Button asChild>
              <Link href={`/patient/pharmacies/${pharmacy.id}?order=true`}>
                <Pill className="size-4 me-1" />
                اطلب الآن
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function InfoRow({ label, value, icon, isLink, link }) {
  return (
    <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg">
      {icon && <span className="size-5 text-teal flex-shrink-0">{typeof icon === 'function' ? <icon /> : icon}</span>}
      <div className="flex-1 min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {isLink ? (
          <a href={link} className="font-medium text-navy text-sm hover:underline">{value}</a>
        ) : (
          <p className="font-medium text-navy text-sm">{value}</p>
        )}
      </div>
    </div>
  );
}

function PharmacyDetailsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <Card>
        <Skeleton className="h-48 w-full rounded-t-xl" />
        <CardContent className="p-6 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
          <Skeleton className="h-[350px] rounded-xl" />
        </CardContent>
      </Card>
      <div className="space-y-3">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    </div>
  );
}

// Export distance calculation for use in other components
export { calculateDistance, formatDistance };