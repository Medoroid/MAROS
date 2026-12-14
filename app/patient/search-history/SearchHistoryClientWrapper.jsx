"use client";

import dynamic from "next/dynamic";

const SearchHistoryClient = dynamic(() => import("./SearchHistoryClient"), {
  ssr: false,
  loading: () => <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>,
});

export default function SearchHistoryClientWrapper() {
  return <SearchHistoryClient />;
}