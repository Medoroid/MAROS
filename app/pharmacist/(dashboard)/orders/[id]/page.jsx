import { OrderDetailsScreen } from "@/components/pharmacist/order-details-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "تفاصيل طلب التوريد — بوابة الصيدلي — MAROS",
  description: "تفاصيل الطلب والأسعار المحفوظة وسجل الحالات مع انتقالات تجريبية.",
};

export default function OrderDetailsPage() {
  return <OrderDetailsScreen />;
}
