import { Suspense } from "react";
import { AdminRolesScreen } from "@/components/admin/roles-screen";


export const metadata = {
  title: "الأدوار — إدارة MAROS",
  description: "إدارة أدوار المستخدمين وصلاحيات المنصة التجريبية.",
};

export default function AdminRolesPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل الأدوار…</div>}>
      <AdminRolesScreen />
    </Suspense>
  );
}
