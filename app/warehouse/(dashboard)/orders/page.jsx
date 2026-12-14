import { Suspense } from "react";
import { WarehouseOrdersScreen } from "@/components/warehouse/orders-screen";


export const metadata = {
  title: "طلبات الشراء — بوابة المخزن — MAROS",
  description: "طلبات توريد الصيدليات مع الفلترة والبحث والحالات.",
};

export default function WarehouseOrdersPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل الطلبات…</div>}>
      <WarehouseOrdersScreen />
    </Suspense>
  );
}
