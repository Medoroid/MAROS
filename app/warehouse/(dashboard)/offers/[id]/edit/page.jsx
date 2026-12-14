import { Suspense } from "react";
import { OfferFormScreen } from "@/components/warehouse/offer-form-screen";


export const metadata = {
  title: "تعديل عرض — بوابة المخزن — MAROS",
  description: "تعديل خصم العرض وصلاحيته دون تغيير الدواء.",
};

export default function EditWarehouseOfferPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ التحميل…</div>}>
      <OfferFormScreen />
    </Suspense>
  );
}
