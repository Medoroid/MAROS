import { OrderSuccessScreen } from "@/components/pharmacist/order-success-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "تم إنشاء الطلب — بوابة الصيدلي — MAROS",
  description: "تأكيد محلي لإنشاء طلب التوريد مع رابط تفاصيل الطلب.",
};

export default function OrderSuccessPage() {
  return <OrderSuccessScreen />;
}
