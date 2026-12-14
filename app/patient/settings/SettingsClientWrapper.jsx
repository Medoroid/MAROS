"use client";

import dynamic from "next/dynamic";

const SettingsClient = dynamic(() => import("./SettingsClient"), {
  ssr: false,
  loading: () => <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>,
});

export default function SettingsClientWrapper() {
  return <SettingsClient />;
}