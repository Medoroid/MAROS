import { Suspense } from "react";
import { OfferFormScreen } from "@/components/warehouse/offer-form-screen";


export const metadata = {
  title: "عرض جديد — بوابة المخزن — MAROS",
  description: "إنشاء عرض خصم زمني على سعر دواء في كتالوج المخزن.",
};

export default function NewWarehouseOfferPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ التحميل…</div>}>
      <OfferFormScreen />
    </Suspense>
  );
}
