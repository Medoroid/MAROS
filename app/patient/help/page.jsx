import { Suspense } from "react";
import HelpClientWrapper from "./HelpClientWrapper";

export default function PatientHelpPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <HelpClientWrapper />
    </Suspense>
  );
}