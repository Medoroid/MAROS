"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Navigation, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { ErrorState, LoadingState } from "@/components/ui";
import { Card } from "@/components/ui/Card";
import { getDataMode } from "@/lib/auth/data-mode";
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
 * Data comes from the real DawaLink backend API:
 *   GET /api/public/pharmacies/:id
 *   GET /api/public/pharmacies/:id/inventory
 * Reviews and branches are shown only when the backend exposes them.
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
  const [loadError, setLoadError] = useState("");

  const { location: userLocation, requestLocation } = useUserLocation({ autoRequest: true });
  const showFavorite = getDataMode() === "mock";

  const loadPharmacyDetails = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const ph = await patientService.getPharmacyDetails(pharmacyId);
      if (!ph) {
        setLoadError("لم يتم العثور على هذه الصيدلية");
        return;
      }

      const lat = ph.pharmacy.lat ?? ph.pharmacy.latitude;
      const lng = ph.pharmacy.lng ?? ph.pharmacy.longitude;
      const pharmacyWithDistance = {
        ...ph.pharmacy,
        lat,
        lng,
        distanceKm: userLocation && lat && lng
          ? formatDistance(calculateDistance(userLocation.lat, userLocation.lng, lat, lng))
          : undefined,
      };

      setPharmacy(pharmacyWithDistance);
      setOffers(ph.offers || []);
      const [revData, branchData] = await Promise.all([
        patientService.getPharmacyReviews(pharmacyId),
        patientService.getPharmacyBranches(pharmacyId),
      ]);
      setReviews(revData || []);
      setBranches(branchData || []);
    } catch (err) {
      setLoadError(err.message || "تعذر تحميل بيانات الصيدلية. يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }, [pharmacyId, userLocation]);

  useEffect(() => {
    const timer = setTimeout(() => loadPharmacyDetails(), 0);
    return () => clearTimeout(timer);
  }, [loadPharmacyDetails]);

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

  if (loading) return <LoadingState message="جاري تحميل بيانات الصيدلية..." />;
  if (loadError || !pharmacy) {
    return (
      <ErrorState
        title="الصيدلية غير متاحة"
        message={loadError}
        onRetry={() => router.push("/patient/pharmacies")}
        retryLabel="العودة للصيدليات"
      />
    );
  }

  return (
    <div className="space-y-6">
      <nav aria-label="مسار التنقل" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-1.5" dir="ltr">
          <li><Link href="/" className="hover:text-navy">الرئيسية</Link></li>
          <li>/</li>
          <li><Link href="/patient/pharmacies" className="hover:text-navy">الصيدليات</Link></li>
          <li>/</li>
          <li className="text-navy">{pharmacy.name}</li>
        </ol>
      </nav>

      <PharmacyProfileHeader
        pharmacy={pharmacy}
        showFavorite={showFavorite}
        onShare={sharePharmacy}
        onOpenDirections={openDirections}
        onRefresh={loadPharmacyDetails}
        loading={loading}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-6">
          <PharmacyInformation pharmacy={pharmacy} />
          <PharmacyLocations pharmacy={pharmacy} branches={branches} />
          {reviews.length > 0 && (
            <PharmacyRatingSummary
              rating={pharmacy.rating}
              reviewCount={reviews.length}
              reviews={reviews}
            />
          )}
          <PharmacyReviews reviews={reviews} />
        </div>

        <div className="lg:col-span-8 space-y-6">
          <Card className="overflow-hidden">
            <div className="relative h-64 md:h-80 bg-navy/5">
              <PharmacyMap
                pharmacies={[
                  pharmacy,
                  ...branches.filter((b) => (b.lat ?? b.latitude) && (b.lng ?? b.longitude)),
                ].filter((b) => (b.lat ?? b.latitude) && (b.lng ?? b.longitude))}
                userLocation={userLocation}
                selectedPharmacyId={pharmacy.id}
                onUserLocationChange={requestLocation}
                height="100%"
                showUserLocation={true}
                interactive={true}
              />
            </div>
            <div className="p-4 bg-muted/50 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-navy">الموقع على الخريطة</span>
                <Button variant="outline" size="sm" onClick={openDirections} className="gap-1">
                  <Navigation className="size-3.5" />
                  الاتجاهات
                </Button>
              </div>
            </div>
          </Card>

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
