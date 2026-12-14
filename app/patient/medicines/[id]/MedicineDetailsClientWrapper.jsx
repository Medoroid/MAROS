"use client";

import MedicineDetailsClient from "./MedicineDetailsClient";
import { useIsClient } from "@/lib/hooks/use-is-client";

export default function MedicineDetailsClientWrapper({ medicineId }) {
  const isClient = useIsClient();

  if (!isClient) {
    return null;
  }

  return <MedicineDetailsClient medicineId={medicineId} />;
}