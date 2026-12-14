import { Suspense } from "react";
import PatientMedicineSearchClient from "./MedicineSearchClient";

export default function PatientMedicineSearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <PatientMedicineSearchClient />
    </Suspense>
  );
}