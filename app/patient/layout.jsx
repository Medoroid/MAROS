import { PatientGuard } from "@/components/patient/PatientGuard";
import { PatientShell } from "@/components/patient/PatientShell";


export const metadata = {
  title: "بوابة المريض — MARO",
  description: "ابحث عن أدويتك، قارن الأسعار، واطلب التوصيل",
};

export default function PatientLayout({ children }) {
  return (
    <PatientGuard>
      <PatientShell>{children}</PatientShell>
    </PatientGuard>
  );
}