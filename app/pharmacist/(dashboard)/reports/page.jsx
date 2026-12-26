import { ReportsScreen } from "@/components/pharmacist/reports-screen";

export const metadata = {
  title: "التقارير — بوابة الصيدلي — MAROS",
  description: "تقارير المشتريات والمبيعات والمخزون مع التصدير CSV.",
};

export default function PharmacistReportsPage() {
  return <ReportsScreen />;
}
