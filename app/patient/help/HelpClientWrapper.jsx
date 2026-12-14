"use client";

import dynamic from "next/dynamic";

const HelpClient = dynamic(() => import("./HelpClient"), {
  ssr: false,
  loading: () => <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>,
});

export default function HelpClientWrapper() {
  return <HelpClient />;
}