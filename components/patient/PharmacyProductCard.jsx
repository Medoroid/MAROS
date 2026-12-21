"use client";

import Link from "next/link";
import { Pill, Clock, Truck, Star } from "lucide-react";
import { Button } from "@/components/ui";
import { Badge, StockBadge, RxBadge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { egp } from "@/lib/data";

/**
 * Pharmacy Product Card
 * Displays a single medicine/product available at the pharmacy.
 */
export function PharmacyProductCard({ offer, pharmacy }) {
  const medicine = offer?.medicine;
  const isRx = medicine?.requiresPrescription;
  const isAvailable = offer?.stock !== "out_of_stock" && offer?.stock !== "out";
  const isLowStock = offer?.stock === "low_stock" || offer?.stock === "low";
  const discount = offer?.discountPercentage || 0;

  return (
    <Link
      href={`/patient/medicines/${medicine?.id || offer?.medicineId}`}
      className={cn(
        "group surface p-4 rounded-xl border border-border transition-all hover:shadow-md",
        isAvailable ? "hover:border-teal/50" : "border-muted/50"
      )}
    >
      <div className="flex flex-col md:flex-row gap-4 items-start">
        {/* Product image placeholder */}
        <div className="flex-shrink-0 size-14 rounded-xl bg-muted/50 flex items-center justify-center">
          <Pill className="size-6 text-teal" />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-start gap-2">
            <h4 className="font-bold text-navy truncate">
              {medicine?.nameAr || medicine?.name || "دواء غير مسمى"}
            </h4>
            {isRx && <RxBadge />}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {medicine?.strength && <span>{medicine.strength}</span>}
            {medicine?.strength && medicine?.form && <span>•</span>}
            {medicine?.form && <span>{medicine.form}</span>}
            {medicine?.pack && (
              <>
                <span>•</span>
                <span>{medicine.pack}</span>
              </>
            )}
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <div className="flex items-baseline gap-1">
                <span className="text-lg font-bold text-teal">
                  {egp(offer?.effectivePrice || offer?.price || 0)}
                </span>
                <span className="text-xs text-muted-foreground">للعلبة</span>
              </div>
              {discount > 0 && (
                <Badge variant="warning" size="sm" className="mt-1">
                  خصم {discount}%
                </Badge>
              )}
            </div>
            <StockBadge stock={offer?.stock || "in_stock"} />
          </div>

          {isAvailable && (
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <svg className="size-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>
                غير متوفر للتوصيل المباشر من هذه الصيدلية
              </span>
            </div>
          )}
        </div>

        {isLowStock && (
          <Badge variant="warning" size="sm" className="absolute top-2 right-2">
            كمية محدودة
          </Badge>
        )}
      </div>
    </Link>
  );
}
