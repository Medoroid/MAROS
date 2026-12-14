import { Suspense } from "react";
import { AdminPharmaciesScreen } from "@/components/admin/pharmacies-screen";


export const metadata = {
  title: "الصيدليات — إدارة MAROS",
  description: "اعتماد الصيدليات التجريبية ومتابعة ارتباطها بالحسابات والطلبات.",
};

export default function AdminPharmaciesPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل الصيدليات…</div>}>
      <AdminPharmaciesScreen />
    </Suspense>
  );
}
