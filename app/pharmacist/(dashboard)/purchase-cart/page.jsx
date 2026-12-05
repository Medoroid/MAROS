import { PurchaseCartScreen } from "@/components/pharmacist/purchase-cart-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "سلة التوريد — بوابة الصيدلي — MAROS",
  description: "بناء طلب توريد من عروض مخزن واحد مع التحقق من الكميات والخصومات.",
};

export default function PurchaseCartPage() {
  return <PurchaseCartScreen />;
}
