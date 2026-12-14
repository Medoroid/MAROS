import { Suspense } from "react";
import MedicineDetailsClientWrapper from "./MedicineDetailsClientWrapper";

export function generateStaticParams() {
  return [{ id: "m1" }];
}

export default async function PatientMedicineDetailsPage({ params }) {
  const { id } = await params;

  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>
      }
    >
      <MedicineDetailsClientWrapper medicineId={id} />
    </Suspense>
  );
}
