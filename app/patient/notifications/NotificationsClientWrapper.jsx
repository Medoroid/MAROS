"use client";

import dynamic from "next/dynamic";

const NotificationsClient = dynamic(() => import("./NotificationsClient"), {
  ssr: false,
  loading: () => <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>,
});

export default function NotificationsClientWrapper() {
  return <NotificationsClient />;
}