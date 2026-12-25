"use client";

import Link from "next/link";
import { MapPin, Truck, Clock, Phone, Pill } from "lucide-react";
import { Button } from "@/components/ui";
import { Card, CardContent } from "@/components/ui";
import { Badge, StockBadge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { egp, n } from "@/lib/services/patient";

export function PharmacyCard({ offer, medicine, rank }) {
  const isBest = rank === 1;

  // Pre-compute conditional elements
  const statusBadge = offer.pharmacy?.isOpen ? (
    <Badge variant="success" size="sm">مفتوح الآن</Badge>
  ) : (
    <Badge variant="destructive" size="sm">مغلق</Badge>
  );

  const isBestBadge = isBest ? <Badge variant="success" size="sm">أفضل سعر</Badge> : null;

  const discountBadge = offer.discountPercentage > 0 ? (
    <Badge variant="warning" size="sm">خصم {offer.discountPercentage}%</Badge>
  ) : null;

  const lowStockText = offer.availability === "low_stock" ? (
    <p className="text-xs text-warning mt-1">({offer.availableQuantity} علبة فقط)</p>
  ) : null;

  const discountBadgeEl = offer.discountPercentage > 0 ? (
    <Badge variant="warning" size="sm">خصم {offer.discountPercentage}%</Badge>
  ) : null;

  const lowStockTextEl = offer.availability === "low_stock" ? (
    <p className="text-xs text-warning mt-1">({offer.availableQuantity} علبة فقط)</p>
  ) : null;

  const addToCartButton = (
    <Button size="sm" variant={offer.availability === "out_of_stock" ? "outline" : "primary"} disabled={offer.availability === "out_of_stock"} asChild>
      <Link href={`/patient/medicines/${medicine.id}?addToCart=${offer.id}&pharmacy=${offer.pharmacyId}`}>
        <Pill className="size-3.5 me-1" />
        أضف للسلة
      </Link>
    </Button>
  );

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
              <span className="font-semibold text-navy">{offer.pharmacy?.name}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><span className="size-3">📍</span>{offer.pharmacy?.area}</span>
              {offer.pharmacy?.distanceKm !== undefined && (
                <span className="flex items-center gap-1"><span className="size-3">📍</span>{n(offer.pharmacy.distanceKm)} كم</span>
              )}
              {offer.pharmacy?.deliveryFee !== undefined && (
                <span className="flex items-center gap-1"><span className="size-3">🚚</span>توصيل: {egp(offer.pharmacy.deliveryFee)}</span>
              )}
              {offer.pharmacy?.etaMin && (
                <span className="flex items-center gap-1"><span className="size-3">⏱</span>{n(offer.pharmacy.etaMin[0])}-{n(offer.pharmacy.etaMin[1])} دقيقة</span>
              )}
              {offer.pharmacy?.workingHours && (
                <span className="flex items-center gap-1"><span className="size-3">🕐</span>{offer.pharmacy.workingHours}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <a href={`/patient/pharmacies/${offer.pharmacyId}`} className="inline-flex items-center gap-1.5 px-2 py-1.5 text-sm font-medium rounded-md border bg-card text-navy hover:bg-muted">
                <span>🗺️</span> عرض على الخريطة
              </a>
              <a href={`tel:${offer.pharmacy?.phone}`} className="inline-flex items-center gap-1.5 px-2 py-1.5 text-sm font-medium rounded-md border bg-card text-navy hover:bg-muted">
                <span>📞</span> اتصل
              </a>
            </div>
          </div>

          {/* Price & Action */}
          <div className="flex flex-col md:items-end md:flex-row md:justify-between gap-4 w-full md:w-auto">
            <div className="text-center md:text-end">
              <div className="flex items-center justify-center md:justify-end gap-2 mb-2">
                <span className="text-2xl font-bold text-teal">{egp(offer.effectivePrice)}</span>
              </div>
              <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold bg-soft-teal text-accent-foreground">متوفر</span>
            </div>

            <div className="flex gap-2">
              <a href={`/patient/pharmacies/${offer.pharmacyId}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-md border bg-card text-navy hover:bg-muted">
                تفاصيل الصيدلية
              </a>
              {addToCartButton}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PharmacyCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="p-4 space-y-2">
        <div className="flex gap-4">
          <div className="w-10 h-10 rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-1/3 bg-muted rounded" />
            <div className="h-4 w-1/2 bg-muted rounded" />
            <div className="h-3 w-1/2 bg-muted rounded" />
          </div>
        </div>
        <div className="h-12 w-32 bg-muted rounded" />
      </div>
    </div>
  );
}