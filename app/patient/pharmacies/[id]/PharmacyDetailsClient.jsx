"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ChevronRight, Star, Heart, Share2, Navigation, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { EmptyState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { n } from "@/lib/data";
import { patientService } from "@/lib/services/patient";
import { useUserLocation, formatDistance, calculateDistance } from "@/hooks/useUserLocation";
import { PharmacyMap } from "@/components/patient/PharmacyMap";
import { PharmacyProfileHeader } from "@/components/patient/PharmacyProfileHeader";
import { PharmacyInformation } from "@/components/patient/PharmacyInformation";
import { PharmacyLocations } from "@/components/patient/PharmacyLocations";
import { PharmacyRatingSummary } from "@/components/patient/PharmacyRatingSummary";
import { PharmacyReviews } from "@/components/patient/PharmacyReviews";
import { PharmacyProductsGrid } from "@/components/patient/PharmacyProductsGrid";

/**
 * Pharmacy Details Client Page
 *
 * Enhanced patient portal page showing:
 * - Pharmacy profile header (name, status, rating, verified badge, contact)
 * - Pharmacy information (details, hours, services)
 * - Pharmacy locations/branches with map
 * - Ratings & reviews with distribution chart
 * - Product search & filters within this pharmacy
 * - All UI states: loading, empty, error
 *
 * Data comes from the real DawaLink backend API:
 *   GET /api/public/pharmacies/:id
 *   GET /api/public/pharmacies/:id/inventory
 */
export default function PharmacyDetailsClient({ pharmacyId: propPharmacyId }) {
  const params = useParams();
  const router = useRouter();
  const pharmacyId = propPharmacyId || params.id;

  const [pharmacy, setPharmacy] = useState(null);
  const [offers, setOffers] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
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
    setError(null);
    try {
      // Fetch pharmacy details + inventory from backend
      const ph = await patientService.getPharmacyDetails(pharmacyId);
      if (!ph) {
        router.push("/patient/pharmacies");
        return;
      }

      // Add distance if user location available
      const pharmacyWithDistance = {
        ...ph.pharmacy,
        distanceKm: userLocation && ph.pharmacy.latitude && ph.pharmacy.longitude
          ? formatDistance(calculateDistance(userLocation.lat, userLocation.lng, ph.pharmacy.latitude, ph.pharmacy.longitude))
          : "—",
      };

      setPharmacy(pharmacyWithDistance);
      setOffers(ph.offers || []);
    } catch (err) {
      console.error("Error loading pharmacy:", err);
      setError("تعذر تحميل بيانات الصيدلية. يرجى المحاولة مرة أخرى.");
      toast.error(setError);
    } finally {
      setLoading(false);
    }
  }, [pharmacyId, router, userLocation]);

  // Initial load
  useEffect(() => {
    const timer = setTimeout(() => loadPharmacyDetails(), 0);
    return () => clearTimeout(timer);
  }, [loadPharmacyDetails]);

  // Load reviews and branches when pharmacy loads
  // Note: Backend public API does not yet expose reviews/branches endpoints,
  // so these remain empty arrays until backend APIs are implemented.
  useEffect(() => {
    if (!pharmacy) return;
    const timer = setTimeout(async () => {
      try {
        const [revData, branchData] = await Promise.all([
          patientService.getPharmacyReviews(pharmacyId),
          patientService.getPharmacyBranches(pharmacyId),
        ]);
        setReviews(revData || []);
        setBranches(branchData || []);
      } catch {
        /* reviews/branches are optional enhancements */
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [pharmacyId, pharmacy]);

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
    if (!pharmacy?.latitude || !pharmacy?.longitude) return;
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto size-16 rounded-full bg-teal/10 flex items-center justify-center mb-4">
            <svg className="size-8 text-teal animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 4a5 5 0 015-5v0a5 5 0 015 5v0a5 5 0 01-5 5v0a5 5 0 01-5-5z" />
            </svg>
          </div>
          <p className="text-sm text-muted-foreground">جاري تحميل بيانات الصيدلية…</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !pharmacy) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <EmptyState
          illustration="pharmacies"
          title={error ? "خطأ في التحميل" : "الصيدلية غير موجودة"}
          description={error || "لم يتم العثور على هذه الصيدلية"}
          action={{
            label: "العودة للصيدليات",
            onClick: () => router.push("/patient/pharmacies"),
            variant: "primary",
          }}
        />
      </div>
    );
  }

  const availableOffers = offers.filter(
    (o) => o.stock !== "out_of_stock" && o.stock !== "out"
  );
  const lowStockOffers = offers.filter(
    (o) => o.stock === "low_stock" || o.stock === "low"
  );

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5" dir="ltr">
          <li className="flex items-center gap-1">
            <Link href="/" className="hover:text-navy">
              <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 011 1m-6 0h6" />
              </svg>
              الرئيسية
            </Link>
          </li>
          <li className="flex items-center gap-1">
            <span className="text-muted-foreground flex-shrink-0" aria-hidden="true">
              <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l3-3-6-6z" />
              </svg>
            </span>
            <Link href="/patient/pharmacies" className="hover:text-navy">
              الصيدليات
            </Link>
          </li>
          <li className="flex items-center gap-1">
            <span className="text-navy">{pharmacy.name}</span>
          </li>
        </ol>
      </nav>

      {/* Pharmacy Profile Header */}
      <PharmacyProfileHeader
        pharmacy={pharmacy}
        isFavorite={isFavorite}
        onToggleFavorite={toggleFavorite}
        onShare={sharePharmacy}
        onOpenDirections={openDirections}
        onRefresh={loadPharmacyDetails}
        loading={loading}
      />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Pharmacy Info (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <PharmacyInformation pharmacy={pharmacy} />
          <PharmacyLocations pharmacy={pharmacy} branches={branches} />
          <PharmacyRatingSummary
            rating={pharmacy.rating}
            reviewCount={pharmacy.reviewCount}
            reviews={reviews}
          />
          <PharmacyReviews reviews={reviews} />
        </div>

        {/* Right Column: Map + Products (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Map Section */}
          <Card className="overflow-hidden">
            <div className="relative h-64 md:h-80 bg-navy/5">
              <div className="absolute inset-0 flex items-center justify-center">
                <svg className="size-24 text-muted-foreground/20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 011 1m-6 0h6" />
                </svg>
              </div>
              <PharmacyMap
                pharmacies={[
                  pharmacy,
                  ...branches.filter((b) => b.latitude && b.longitude),
                ].filter((b) => b.latitude && b.longitude)}
                userLocation={userLocation}
                selectedPharmacyId={pharmacy.id}
                height="100%"
                showUserLocation={true}
                interactive={true}
              />
            </div>
            <div className="p-4 bg-muted/50 border-t border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg className="size-4 text-teal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 011 1m-6 0h6" />
                  </svg>
                  <span className="font-semibold text-navy">الموقع على الخريطة</span>
                </div>
                <Button variant="outline" size="sm" onClick={openDirections} className="gap-1">
                  <Navigation className="size-3.5" />
                  الاتجاهات
                </Button>
              </div>
            </div>
          </Card>

          {/* Products Section */}
          <PharmacyProductsGrid
            pharmacy={pharmacy}
            offers={offers}
            loading={false}
            error={null}
          />
        </div>
      </div>
    </div>
  );
}

export { calculateDistance, formatDistance };
