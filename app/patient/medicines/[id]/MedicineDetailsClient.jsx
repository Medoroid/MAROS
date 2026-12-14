"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Heart, Share2, MapPin, Truck, Pill, Factory, Tag, AlertCircle, CheckCircle, ChevronLeft, ChevronRight, Clock, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Badge, StockBadge, RxBadge, CategoryBadge } from "@/components/ui";
import { MedicineThumb } from "@/components/maros";
import { EmptyState, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils";
import { n, egp } from "@/lib/data";
import { mockPatientService } from "@/services/mock/patient.service";
import { getMedicine, getPharmacy, getPharmacyOffersForMedicine, pharmacies } from "@/data/mock";

export default function MedicineDetailsClient({ medicineId: propMedicineId }) {
  const params = useParams();
  const router = useRouter();
  const medicineId = propMedicineId || params.id;

  const [medicine, setMedicine] = useState(null);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  const loadMedicineDetails = useCallback(async () => {
    setLoading(true);
    try {
      const result = await mockPatientService.getMedicineDetails(medicineId);
      if (!result) {
        router.push("/patient/medicines");
        return;
      }
      setMedicine(result.medicine);
      setOffers(result.offers || []);
    } catch (error) {
      console.error("Error loading medicine:", error);
      router.push("/patient/medicines");
    } finally {
      setLoading(false);
    }
  }, [medicineId, router]);

  const checkSavedStatus = useCallback(async () => {
    try {
      const saved = await mockPatientService.getSavedMedicines();
      setIsSaved(saved.some(s => s.medicineId === medicineId));
    } catch (error) {
      console.error("Error checking saved status:", error);
    }
  }, [medicineId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadMedicineDetails();
      checkSavedStatus();
    }, 0);
    return () => clearTimeout(timer);
  }, [checkSavedStatus, loadMedicineDetails]);

  const toggleSave = async () => {
    try {
      if (isSaved) {
        await mockPatientService.unsaveMedicine(medicineId);
        toast.success("تم إزالة الدواء من المحفوظات");
      } else {
        await mockPatientService.saveMedicine(medicineId);
        toast.success("تم حفظ الدواء");
      }
      setIsSaved(!isSaved);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const addOfferToCart = async (offerId) => {
    try {
      await mockPatientService.addToCart(offerId, 1);
      toast.success("تمت إضافة الدواء إلى السلة");
      router.push("/patient/cart");
    } catch (error) {
      toast.error(error.message);
    }
  };

  const shareMedicine = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({ title: medicine?.nameAr, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("تم نسخ رابط الدواء");
      }
    } catch {
      toast.error("تعذرت المشاركة");
    }
  };

  if (loading) {
    return <MedicineDetailsSkeleton />;
  }

  if (!medicine) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <EmptyState
          illustration="medicines"
          title="الدواء غير موجود"
          description="لم يتم العثور على هذا الدواء في الكتالوج"
          action={{
            label: "العودة للبحث",
            onClick: () => router.push("/patient/medicines"),
            variant: "primary",
          }}
        />
      </div>
    );
  }

  const availableOffers = offers.filter(o => o.availability !== "out_of_stock");
  const sortedOffers = [...availableOffers].sort((a, b) => a.effectivePrice - b.effectivePrice);
  const bestOffer = sortedOffers[0];

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-1">
        <ChevronRight className="size-4" />
        رجوع
      </Button>

      {/* Medicine Header */}
      <Card className="border-navy/20">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6">
            {/* Image Gallery */}
            <div className="flex-shrink-0 w-full md:w-64">
              <div className="aspect-square rounded-xl bg-muted/50 flex items-center justify-center overflow-hidden relative">
                <MedicineThumb id={medicine.id} className="size-full" />
                {medicine.requiresPrescription && (
                  <div className="absolute top-3 start-3">
                    <RxBadge />
                  </div>
                )}
              </div>
              <div className="flex gap-2 mt-3 justify-center">
                {[1, 2, 3].map((i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i - 1)}
                    className={cn("size-16 rounded-lg border-2 transition-colors", activeImage === i - 1 ? "border-navy" : "border-border")}
                  >
                    <MedicineThumb id={medicine.id} className="size-full opacity-70" />
                  </button>
                ))}
              </div>
            </div>

            {/* Medicine Info */}
            <div className="flex-1 min-w-0 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CategoryBadge category={medicine.category} />
                  <h1 className="text-2xl md:text-3xl font-bold text-navy mt-2">{medicine.nameAr}</h1>
                  <p className="text-lg text-muted-foreground">{medicine.name}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Button variant={isSaved ? "destructive" : "outline"} onClick={toggleSave} className="gap-2">
                    <Heart className="size-4" />
                    {isSaved ? "محفوظ" : "حفظ"}
                  </Button>
                  <Button variant="outline" onClick={shareMedicine} className="gap-2">
                    <Share2 className="size-4" />
                    مشاركة
                  </Button>
                </div>
              </div>

              {/* Key Details */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-xl">
                <DetailItem label="المادة الفعالة" value={medicine.activeIngredient} icon={Pill} />
                <DetailItem label="التركيز" value={medicine.strength} icon={Tag} />
                <DetailItem label="الشكل الدوائي" value={medicine.form} icon={Pill} />
                <DetailItem label="الحجم" value={medicine.packSize} icon={Factory} />
              </div>

              {/* Manufacturer & Description */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Factory className="size-4" />
                  <span>الشركة المصنعة: <span className="text-navy font-medium">{medicine.manufacturer} ({medicine.manufacturerAr})</span></span>
                </div>
                {medicine.descriptionAr && (
                  <div className="pt-4 border-t border-border">
                    <h3 className="font-semibold text-navy mb-2">وصف الدواء</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{medicine.descriptionAr}</p>
                  </div>
                )}
              </div>

              {/* Price Summary */}
              {bestOffer && (
                <div className="p-4 bg-teal/10 border border-teal/20 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-teal">أفضل سعر متاح</span>
                    <span className="text-2xl font-bold text-teal">{egp(bestOffer.effectivePrice)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">في صيدلية {bestOffer.pharmacy?.name}</span>
                    <span className="font-medium">{bestOffer.availability === "in_stock" ? "متوفر" : "كمية محدودة"}</span>
                  </div>
                  <Button asChild className="w-full mt-2" variant="teal">
                    <Link href={`/patient/medicines/${medicine.id}/pharmacies`}>
                      عرض جميع الصيدليات والأسعار
                      <MapPin className="size-4 ms-2" />
                    </Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Full Pharmacy Comparison */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-navy">مقارنة الأسعار في الصيدليات</h2>
          <Button asChild variant="ghost" size="sm">
            <Link href={`/patient/medicines/${medicine.id}/pharmacies`}>
              عرض الكل <ChevronLeft className="size-3 ms-1" />
            </Link>
          </Button>
        </div>

        {sortedOffers.length === 0 ? (
          <EmptyState
            illustration="pharmacies"
            title="غير متوفر حالياً"
            description="هذا الدواء غير متوفر في أي صيدلية حالياً. يمكنك حفظه لاستلام إشعار عند توفره."
            action={{
              label: isSaved ? "محفوظ بالفعل" : "حفظ للمتابعة",
              onClick: toggleSave,
              variant: isSaved ? "outline" : "primary",
            }}
          />
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {sortedOffers.map((offer, index) => (
              <PharmacyOfferRow key={offer.id} offer={offer} rank={index + 1} medicine={medicine} />
            ))}
          </div>
        )}
      </section>

      {/* Additional Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Tag className="size-5" />
            معلومات إضافية
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InfoRow label="الباركود" value={medicine.barcode || "غير متوفر"} />
          <InfoRow label="الفئة العلاجية" value={medicine.categoryLabel} />
          <InfoRow label="يحتاج روشتة" value={medicine.requiresPrescription ? "نعم" : "لا"} />
          <InfoRow label="رقم التسجيل" value={medicine.registrationNumber || "غير متوفر"} />
        </CardContent>
      </Card>
    </div>
  );
}

function DetailItem({ label, value, icon: Icon }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center p-3 bg-background rounded-lg border border-border">
      <Icon className="size-5 text-teal" />
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-medium text-navy text-sm truncate max-w-full">{value}</span>
    </div>
  );
}

function PharmacyOfferRow({ offer, rank, medicine }) {
  const isBest = rank === 1;
  const pharmacyUrl = "/patient/pharmacies/" + offer.pharmacyId;
  return (
    <Link
      href={pharmacyUrl}
      className={cn("flex items-center gap-4 p-4 surface transition-all hover:shadow-md", isBest && "border-teal/30 bg-teal/5")}
    >
      <div className={cn("flex items-start gap-4 flex-1 min-w-0", isBest && "border-r-0 md:border-r md:border-teal/30 md:pr-6")}>
        <div className={cn("flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center font-bold text-white", isBest ? "bg-teal" : "bg-muted")}>
          {rank}
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-navy truncate">{offer.pharmacy?.name}</span>
            {isBest && <Badge variant="success" size="sm">أفضل سعر</Badge>}
            {offer.pharmacy?.isOpen ? (
              <Badge variant="success" size="sm">مفتوح الآن</Badge>
            ) : (
              <Badge variant="destructive" size="sm">مغلق</Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><MapPin className="size-3" />{offer.pharmacy?.area}</span>
            <span className="flex items-center gap-1"><MapPin className="size-3" />{offer.pharmacy?.distanceKm} كم</span>
            <span className="flex items-center gap-1"><Truck className="size-3" />توصيل: {offer.pharmacy?.deliveryFee} ج.م</span>
            <span className="flex items-center gap-1"><Clock className="size-3" />{offer.pharmacy?.etaMin[0]}-{offer.pharmacy?.etaMin[1]} دقيقة</span>
            <span className="flex items-center gap-1"><Pill className="size-3" />{offer.pharmacy?.workingHours}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.open("/patient/pharmacies/" + offer.pharmacyId, "_blank"); }}>
              <MapPin className="size-3.5 me-1" />
              عرض على الخريطة
            </Button>
            <Button variant="outline" size="sm" onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.open("tel:" + offer.pharmacy?.phone, "_blank"); }}>
              <Phone className="size-3.5 me-1" />
              اتصل
            </Button>
          </div>
        </div>

        {/* Price & Action */}
        <div className="flex flex-col md:items-end md:flex-row md:justify-between gap-4 w-full md:w-auto">
          <div className={cn("text-center md:text-end", isBest && "border-r-0 md:border-r md:border-teal/30 md:pr-6")}>
            <div className="flex items-center justify-center md:justify-end gap-2 mb-2">
              <span className="text-2xl font-bold text-teal">{egp(offer.effectivePrice)}</span>
              {offer.discountPercentage > 0 && (
                <Badge variant="warning" size="sm">خصم {offer.discountPercentage}%</Badge>
              )}
            </div>
            <StockBadge stock={offer.availability} />
            {offer.availability === "low_stock" && (
              <p className="text-xs text-warning mt-1">({offer.availableQuantity} علبة فقط)</p>
            )}
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={(e) => { e.preventDefault(); e.stopPropagation(); window.open("/patient/pharmacies/" + offer.pharmacyId, "_blank"); }}>
              تفاصيل الصيدلية
            </Button>
            <Button size="sm" variant={offer.availability === "out_of_stock" ? "outline" : "primary"} disabled={offer.availability === "out_of_stock"} onClick={(e) => { e.preventDefault(); e.stopPropagation(); addOfferToCart(offer.id); }}>
              <Pill className="size-3.5 me-1" />
              أضف للسلة
            </Button>
          </div>
        </div>
      </div>
    </Link>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="p-4 bg-muted/50 rounded-lg">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-medium text-navy mt-1">{value}</p>
    </div>
  );
}

function MedicineDetailsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6">
            <Skeleton className="w-full md:w-64 aspect-square rounded-xl" />
            <div className="flex-1 space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="space-y-3">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
    </div>
  );
}