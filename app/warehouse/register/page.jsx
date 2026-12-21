import { Suspense } from "react";
import { WarehouseRegisterScreen } from "@/components/dashboard/warehouse-register-screen";

export const metadata = { title: "إنشاء حساب مخزن — MAROS" };

export default function WarehouseRegisterPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-muted-foreground">جارٍ التحميل…</div>}>
      <WarehouseRegisterScreen />
    </Suspense>
  );
}
