import { PatientOrderDetailsScreen } from "@/components/pharmacist/patient-order-details-screen";


export const metadata = {
  title: "تفاصيل طلب مريض — بوابة الصيدلي — MAROS",
  description: "مراجعة أصناف طلب المريض وأسعاره وروشتته وسجله الزمني وإجراءات القبول والرفض (بيانات تجريبية).",
};

export default function PatientOrderDetailsPage() {
  return <PatientOrderDetailsScreen />;
}
