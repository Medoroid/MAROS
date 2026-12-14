import { Suspense } from "react";
import { AdminUsersScreen } from "@/components/admin/users-screen";


export const metadata = {
  title: "المستخدمون — إدارة MAROS",
  description: "إدارة الحسابات التجريبية وحالاتها وأدوارها.",
};

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل المستخدمين…</div>}>
      <AdminUsersScreen />
    </Suspense>
  );
}
