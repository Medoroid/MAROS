import { Suspense } from "react";
import { AdminApprovalsScreen } from "@/components/admin/approvals-screen";


export const metadata = {
  title: "الاعتمادات — إدارة MAROS",
  description: "اعتماد الصيدليات والمخازن التجريبية ومراجعة مستنداتها.",
};

export default function AdminApprovalsPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل الاعتمادات…</div>}>
      <AdminApprovalsScreen />
    </Suspense>
  );
}
