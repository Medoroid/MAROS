import { Suspense } from "react";
import { AdminOrdersScreen } from "@/components/admin/orders-screen";


export const metadata = {
  title: "مركز الطلبات — إدارة MAROS",
  description: "مراقبة منفصلة لطلبات المرضى وطلبات التوريد دون تعديلها.",
};

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل الطلبات…</div>}>
      <AdminOrdersScreen />
    </Suspense>
  );
}
