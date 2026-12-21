import { PatientGuard } from "@/components/patient/PatientGuard";
import { AddressEditScreen } from "@/components/address-edit-screen";


export const metadata = {
  title: "عنوان التوصيل — MAROS",
  description: "ضيف أو عدّل عنوان التوصيل وتفاصيل العمارة والدور والشقة.",
};

export default async function AddressEditPage({ searchParams }) {
  const sp = await searchParams;
  return (
    <PatientGuard>
      <AddressEditScreen id={typeof sp?.id === "string" ? sp.id : null} />
    </PatientGuard>
  );
}
