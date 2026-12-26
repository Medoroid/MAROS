import { ShipmentsScreen } from "@/components/pharmacist/shipments-screen";

export const metadata = {
  title: "الشحنات الواردة — بوابة الصيدلي — MAROS",
  description: "متابعة الشحنات الواردة من المخازن وتأكيد الاستلام.",
};

export default function PharmacistShipmentsPage() {
  return <ShipmentsScreen />;
}
