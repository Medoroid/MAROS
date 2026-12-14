"use client";

import dynamic from "next/dynamic";

const AddressFormClient = dynamic(() => import("./AddressFormClient"), {
  ssr: false,
  loading: () => <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>,
});

export default function AddressFormWrapper({ mode, addressId, id }) {
  return <AddressFormClient mode={mode} addressId={addressId} id={id} />;
}