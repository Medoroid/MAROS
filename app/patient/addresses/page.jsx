import { Suspense } from "react";
import AddressesClient from "./AddressesClient";

export default function PatientAddressesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <AddressesClient />
    </Suspense>
  );
}