import { Suspense } from "react";
import { AdminWarehousesScreen } from "@/components/admin/warehouses-screen";


export const metadata = {
  title: "المخازن — إدارة MAROS",
  description: "اعتماد مخازن التوريد التجريبية ومتابعة طلبات الشراء.",
};

export default function AdminWarehousesPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل المخازن…</div>}>
      <AdminWarehousesScreen />
    </Suspense>
  );
}
