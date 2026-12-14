import { Suspense } from "react";
import MedicinePharmaciesClientWrapper from "./MedicinePharmaciesClientWrapper";

export function generateStaticParams() {
  return [{ id: "m1" }];
}

export default async function PatientMedicinePharmaciesPage({ params }) {
  const { id } = await params;

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <MedicinePharmaciesClientWrapper medicineId={id} />
    </Suspense>
  );
}
