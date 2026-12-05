import { OrdersScreen } from "@/components/pharmacist/orders-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "طلبات التوريد — بوابة الصيدلي — MAROS",
  description: "قائمة طلبات التوريد مع تصفية حسب المخزن والحالة ورقم الطلب.",
};

export default function OrdersPage() {
  return <OrdersScreen />;
}
