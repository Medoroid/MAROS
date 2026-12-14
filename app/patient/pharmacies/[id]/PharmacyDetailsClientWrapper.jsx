"use client";

import dynamic from "next/dynamic";
import { useIsClient } from "@/lib/hooks/use-is-client";

const PharmacyDetailsClient = dynamic(() => import("./PharmacyDetailsClient"), {
  ssr: false,
  loading: () => <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>,
});

export default function PharmacyDetailsClientWrapper({ pharmacyId }) {
  const isClient = useIsClient();

  if (!isClient) {
    return <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>;
  }

  return <PharmacyDetailsClient pharmacyId={pharmacyId} />;
}