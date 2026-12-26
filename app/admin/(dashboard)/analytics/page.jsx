import { Suspense } from "react";
import { AdminAnalyticsScreen } from "@/components/admin/analytics-screen";


export const metadata = {
  title: "التحليلات — إدارة MAROS",
  description: "إحصائيات المنصة: الطلبات، المبيعات، المستخدمون، والصيدليات والمخازن.",
};

export default function AdminAnalyticsPage() {
  return (
    <Suspense fallback={<div className="border bg-card p-8 text-center text-xs text-muted-foreground">جارٍ تحميل التحليلات…</div>}>
      <AdminAnalyticsScreen />
    </Suspense>
  );
}
