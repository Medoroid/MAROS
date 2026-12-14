import { Suspense } from "react";
import SettingsClientWrapper from "./SettingsClientWrapper";

export default function PatientSettingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <SettingsClientWrapper />
    </Suspense>
  );
}