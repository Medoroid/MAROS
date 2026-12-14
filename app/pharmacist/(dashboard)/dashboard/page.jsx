import { DashboardScreen } from "@/components/pharmacist/dashboard-screen";


export const metadata = {
  title: "لوحة تحكم الصيدلي — MAROS",
  description: "نظرة سريعة على طلبات التوريد والعروض والإشعارات في الوضع التجريبي.",
};

export default function DashboardPage() {
  return <DashboardScreen />;
}
