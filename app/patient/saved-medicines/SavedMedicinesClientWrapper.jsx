"use client";

import dynamic from "next/dynamic";

const SavedMedicinesClient = dynamic(() => import("./SavedMedicinesClient"), {
  ssr: false,
  loading: () => <div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>,
});

export default function SavedMedicinesClientWrapper() {
  return <SavedMedicinesClient />;
}