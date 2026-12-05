import { WarehousesScreen } from "@/components/pharmacist/warehouses-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "دليل المخازن — بوابة الصيدلي — MAROS",
  description: "مخازن التوريد الوهمية مع معلومات الاتصال وعدد العروض.",
};

export default function WarehousesPage() {
  return <WarehousesScreen />;
}
