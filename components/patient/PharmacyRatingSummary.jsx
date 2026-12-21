"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Pharmacy Rating Summary
 * Shows average rating, total count, and 1-5 star distribution bar chart.
 */
export function PharmacyRatingSummary({ rating, reviewCount, reviews }) {
  const total = reviewCount || (reviews?.length || 0);
  const avg = rating || 0;

  // Calculate distribution
  const distribution = calculateDistribution(reviews || [], total);

  return (
    <section className="space-y-5">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="text-center">
          <div className="text-3xl font-bold text-navy">{avg.toFixed(1)}</div>
          <div className="flex items-center gap-1 text-warning">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} className={cn("size-4", i <= Math.round(avg) ? "fill-current" : "")} />
            ))}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {total} تقييم
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = distribution[star] || 0;
              const percentage = total > 0 ? (count / total) * 100 : 0;
              return (
                <RatingRow key={star} star={star} count={count} percentage={percentage} />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function RatingRow({ star, count, percentage }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-8 text-right text-xs text-muted-foreground">
        {star} <Star className="size-3 fill-current text-warning" />
      </div>
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-teal rounded-full" style={{ width: `${percentage}%` }} />
      </div>
      <div className="w-10 text-right text-xs font-medium text-navy">
        {n(count)} ({percentage.toFixed(0)}%)
      </div>
    </div>
  );
}

function calculateDistribution(reviews, total) {
  const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  reviews.forEach((r) => {
    if (dist[r.rating] !== undefined) dist[r.rating]++;
  });
  return dist;
}

function n(v) {
  return new Intl.NumberFormat("ar-EG").format(v);
}
