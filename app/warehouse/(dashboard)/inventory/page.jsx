import { Suspense } from "react";
import { WarehouseInventoryScreen } from "@/components/warehouse/inventory-screen";


export const metadata = {
  title: "المخزون — بوابة المخزن — MAROS",
  description: "أرصدة المخزون والكميات المحجوزة وحركات التعديل.",
};

export default function WarehouseInventoryPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل المخزون…</div>}>
      <WarehouseInventoryScreen />
    </Suspense>
  );
}
