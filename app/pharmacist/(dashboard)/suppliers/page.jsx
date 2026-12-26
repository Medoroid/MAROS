import { SuppliersScreen } from "@/components/pharmacist/suppliers-screen";

export const metadata = {
  title: "الموردون — بوابة الصيدلي — MAROS",
  description: "قائمة المخازن والموردين وشروط الدفع وسجل طلبات كل مورد.",
};

export default function PharmacistSuppliersPage() {
  return <SuppliersScreen />;
}
