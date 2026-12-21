import { PatientGuard } from "@/components/patient/PatientGuard";
import { AddressesScreen } from "@/components/addresses-screen";

export const metadata = {
  title: "عناوين التوصيل — MAROS",
  description: "اختار عنوان التوصيل أو ضيف عنوان جديد.",
};

export default function AddressesPage() {
  return (
    <PatientGuard>
      <AddressesScreen />
    </PatientGuard>
  );
}
