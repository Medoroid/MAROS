import { Suspense } from "react";
import AddressFormClientWrapper from "../../AddressFormClientWrapper";

export function generateStaticParams() {
  return [{ id: "edit" }];
}

export default async function PatientAddressEditPage({ params }) {
  const { id } = await params;

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <AddressFormClientWrapper mode="edit" addressId={id} id={id} />
    </Suspense>
  );
}