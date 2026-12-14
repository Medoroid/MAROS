"use client";

import dynamic from "next/dynamic";

const MedicinePharmaciesClient = dynamic(() => import("./MedicinePharmaciesClient"), {
  ssr: false,
  loading: () => <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>,
});

export default function MedicinePharmaciesClientWrapper({ medicineId }) {
  return <MedicinePharmaciesClient medicineId={medicineId} />;
}