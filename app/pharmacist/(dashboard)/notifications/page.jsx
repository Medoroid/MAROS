import { NotificationsScreen } from "@/components/pharmacist/notifications-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "إشعارات الصيدلي — بوابة الصيدلي — MAROS",
  description: "إشعارات محلية مشتقة من أحداث طلبات التوريد التجريبية.",
};

export default function NotificationsPage() {
  return <NotificationsScreen />;
}
