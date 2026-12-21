"use client";

import { Star, User, Clock } from "lucide-react";
import { Card, CardContent } from "@/components/ui";
import { cn } from "@/lib/utils";

/**
 * Pharmacy Reviews
 * Displays user reviews list sorted newest first.
 */
export function PharmacyReviews({ reviews }) {
  const sorted = [...(reviews || [])].sort(
    (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
  );

  if (sorted.length === 0) {
    return (
      <Card className="p-6 text-center text-muted-foreground">
        <CardContent>
          <div className="flex flex-col items-center gap-3">
            <Star className="size-12 text-muted-foreground/30" />
            <p>لا توجد تقييمات حتى الآن</p>
            <p className="text-[11px]">كن أول من يشارك رأيك عن هذه الصيدلية</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        <div className="space-y-4">
          {sorted.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ReviewCard({ review }) {
  return (
    <div className="p-4 border-b border-border last:border-b-0">
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 size-8 rounded-full bg-muted flex items-center justify-center">
          <User className="size-4 text-muted-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-navy text-sm">{review.userName || "مستخدم"}</span>
            <div className="flex items-center gap-0.5 text-warning">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className={cn("size-3", i <= review.rating ? "fill-current" : "")} />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
            <Clock className="size-3" />
            <span>{formatDate(review.date)}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed">{review.comment}</p>
        </div>
      </div>
    </div>
  );
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}
