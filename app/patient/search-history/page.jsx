import { Suspense } from "react";
import SearchHistoryClientWrapper from "./SearchHistoryClientWrapper";

export default function PatientSearchHistoryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <SearchHistoryClientWrapper />
    </Suspense>
  );
}