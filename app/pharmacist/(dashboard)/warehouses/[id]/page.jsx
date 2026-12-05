import { WarehouseDetailsScreen } from "@/components/pharmacist/warehouse-details-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "تفاصيل المخزن — بوابة الصيدلي — MAROS",
  description: "ملف المخزن التجريبي وعروضه القابلة للمراجعة والإضافة إلى سلة التوريد.",
};

export default function WarehouseDetailsPage() {
  return <WarehouseDetailsScreen />;
}
