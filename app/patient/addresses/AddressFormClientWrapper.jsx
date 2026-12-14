"use client";

import dynamic from "next/dynamic";
import { useIsClient } from "@/lib/hooks/use-is-client";

const AddressFormClient = dynamic(() => import("./AddressFormClient"), {
  ssr: false,
  loading: () => <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>,
});

export default function AddressFormClientWrapper({ mode, addressId, id }) {
  const isClient = useIsClient();

  if (!isClient) {
    return <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>;
  }

  return <AddressFormClient mode={mode} addressId={addressId} id={id} />;
}