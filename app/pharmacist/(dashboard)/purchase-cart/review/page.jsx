import { PurchaseReviewScreen } from "@/components/pharmacist/purchase-review-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "مراجعة طلب التوريد — بوابة الصيدلي — MAROS",
  description: "مراجعة الأصناف والأسعار والخصومات قبل إنشاء طلب التوريد محليًا.",
};

export default function PurchaseReviewPage() {
  return <PurchaseReviewScreen />;
}
