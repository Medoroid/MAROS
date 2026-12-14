import { Suspense } from "react";
import { MedicineFormScreen } from "@/components/warehouse/medicine-form-screen";


export const metadata = {
  title: "إضافة دواء — بوابة المخزن — MAROS",
  description: "إضافة دواء تجريبي إلى كتالوج المخزن مع مخزون ابتدائي وسعر.",
};

export default function NewWarehouseMedicinePage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ التحميل…</div>}>
      <MedicineFormScreen />
    </Suspense>
  );
}
