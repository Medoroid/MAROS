import { Suspense } from "react";
import { AdminActivityScreen } from "@/components/admin/activity-screen";


export const metadata = {
  title: "سجل النشاط — إدارة MAROS",
  description: "سجل قراءة فقط لإجراءات الإدارة وأحداث الطلبات مع تصدير للأعلى فقط.",
};

export default function AdminActivityPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل سجل النشاط…</div>}>
      <AdminActivityScreen />
    </Suspense>
  );
}
