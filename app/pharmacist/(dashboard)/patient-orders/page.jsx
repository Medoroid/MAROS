import { PatientOrdersScreen } from "@/components/pharmacist/patient-orders-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "طلبات المرضى — بوابة الصيدلي — MAROS",
  description: "إدارة الطلبات الواردة من المرضى: البحث والتصفية ومراجعة الروشتات والقبول والتجهيز (بيانات تجريبية).",
};

export default function PatientOrdersPage() {
  return <PatientOrdersScreen />;
}
