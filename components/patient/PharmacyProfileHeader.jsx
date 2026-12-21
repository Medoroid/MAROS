"use client";

import Link from "next/link";
import {
  MapPin,
  Truck,
  Clock,
  Phone,
  Star,
  Heart,
  Mail,
  Share2,
  Navigation,
  Map,
  List,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Badge, StockBadge, RxBadge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { egp } from "@/lib/data";

/**
 * Pharmacy Profile Header
 * Displays pharmacy name, status badge, rating, contact info, and action buttons.
 */
export function PharmacyProfileHeader({
  pharmacy,
  isFavorite,
  onToggleFavorite,
  onShare,
  onOpenDirections,
  onRefresh,
  loading,
}) {
  const openDirections = () => {
    if (!pharmacy?.latitude || !pharmacy?.longitude) return;
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const isOpen = pharmacy?.location_status === "active" || pharmacy?.status === "active";
  const rating = pharmacy?.rating || 0;
  const reviewCount = pharmacy?.reviewCount || 0;
  const isVerified = pharmacy?.isVerified || pharmacy?.location_status === "verified";

  return (
    <div className="space-y-5">
      {/* Top row: back, title, actions */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => window.history.back()} className="gap-1">
            <svg className="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
            </svg>
            رجوع
          </Button>
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-navy">{pharmacy?.name}</h1>
            <p className="text-sm text-muted-foreground">{pharmacy?.area || pharmacy?.city || ""}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
          <Button variant="outline" onClick={onShare} className="gap-2" disabled={loading}>
            <Share2 className="size-4" />
            مشاركة
          </Button>
          <Button
            variant={isFavorite ? "destructive" : "outline"}
            onClick={onToggleFavorite}
            className="gap-2"
            disabled={loading}
          >
            {isFavorite ? <Heart className="size-4 fill-current" /> : <Heart className="size-4" />}
            {isFavorite ? "محفوظة" : "حفظ"}
          </Button>
          <Button variant="outline" onClick={openDirections} className="gap-2">
            <Navigation className="size-4" />
            الاتجاهات
          </Button>
          <Button
            variant="outline"
            onClick={onRefresh}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className="size-4" />
            تحديث
          </Button>
        </div>
      </div>

      {/* Status & rating row */}
      <div className="flex items-center gap-3 flex-wrap">
        <Badge
          variant={isOpen ? "success" : "destructive"}
          size="sm"
        >
          {isOpen ? "مفتوح الآن" : "مغلق"}
        </Badge>
        <span className="flex items-center gap-1 text-sm text-muted-foreground">
          <Star className="size-3 text-warning" />
          {rating.toFixed(1)}
        </span>
        <span className="flex items-center gap-1 text-sm text-muted-foreground">
          <svg className="size-3 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.357-1.333m0 0a3 3 0 011.333-5c0-2.283-.74-4.027-1.333-5.333m0 0a3 3 0 00-1.333-5.333c0-2.283-.74-4.027-1.333-5.333m0 0a3 3 0 01-1.333-5c0-2.283-.74-4.027-1.333-5.333m0 0A3 3 0 0117 20v2" />
          </svg>
          {reviewCount} تقييم
        </span>
        {isVerified && (
          <Badge variant="teal" size="sm">
            <svg className="size-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            موثقة
          </Badge>
        )}
      </div>

      {/* Contact & delivery info */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
        <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
          <Phone className="size-4 text-teal" />
          <span className="font-medium text-navy">{pharmacy?.phone || "غير متوفر"}</span>
        </div>
        <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
          <MapPin className="size-4 text-teal" />
          <span className="font-medium text-navy">{formatDistance(pharmacy?.distanceKm)}</span>
        </div>
        <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
          <Truck className="size-4 text-teal" />
          <span className="font-medium text-navy">
            {pharmacy?.deliveryFee ? `${pharmacy.deliveryFee} ج.م` : "—"}
          </span>
        </div>
        <div className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
          <Clock className="size-4 text-teal" />
          <span className="font-medium text-navy">
            {pharmacy?.etaMin ? `${pharmacy.etaMin[0]}-${pharmacy.etaMin[1]} د` : "—"}
          </span>
        </div>
      </div>
    </div>
  );
}

function formatDistance(km) {
  if (km === null || km === undefined || km === "—") return "—";
  if (typeof km === "string") return km;
  if (km < 1) return `${Math.round(km * 1000)} م`;
  if (km < 10) return `${km.toFixed(1)} كم`;
  return `${Math.round(km)} كم`;
}
