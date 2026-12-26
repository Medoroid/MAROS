import { InventoryScreen } from "@/components/pharmacist/inventory-screen";

export const metadata = {
  title: "مخزون الصيدلية — بوابة الصيدلي — MAROS",
  description: "إدارة مخزون الصيدلية، حدود إعادة الطلب، وسجل حركات المخزون.",
};

export default function PharmacistInventoryPage() {
  return <InventoryScreen />;
}
