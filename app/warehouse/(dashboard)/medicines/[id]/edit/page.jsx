import { Suspense } from "react";
import { MedicineFormScreen } from "@/components/warehouse/medicine-form-screen";


export const metadata = {
  title: "تعديل دواء — بوابة المخزن — MAROS",
  description: "تعديل هوية الدواء وسعر البيع مع حفظ أثر التغيير.",
};

export default function EditWarehouseMedicinePage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ التحميل…</div>}>
      <MedicineFormScreen />
    </Suspense>
  );
}
