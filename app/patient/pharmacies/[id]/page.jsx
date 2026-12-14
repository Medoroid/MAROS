import { Suspense } from "react";
import PharmacyDetailsClientWrapper from "./PharmacyDetailsClientWrapper";

export function generateStaticParams() {
  return [{ id: "p1" }];
}

export default async function PatientPharmacyDetailsPage({ params }) {
  const { id } = await params;

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <PharmacyDetailsClientWrapper pharmacyId={id} />
    </Suspense>
  );
}