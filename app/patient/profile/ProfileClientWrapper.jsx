"use client";

import dynamic from "next/dynamic";

const ProfileClient = dynamic(() => import("./ProfileClient"), {
  ssr: false,
  loading: () => <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>,
});

export default function ProfileClientWrapper() {
  return <ProfileClient />;
}