import { Suspense } from "react";
import { AdminOffersScreen } from "@/components/admin/offers-screen";


export const metadata = {
  title: "عروض المنصة — إدارة MAROS",
  description: "إدارة عروض المنصة التجريبية وتفعيلها وتعطيلها وحذفها.",
};

export default function AdminOffersPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل العروض…</div>}>
      <AdminOffersScreen />
    </Suspense>
  );
}
