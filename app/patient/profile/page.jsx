import { Suspense } from "react";
import ProfileClientWrapper from "./ProfileClientWrapper";

export default function PatientProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <ProfileClientWrapper />
    </Suspense>
  );
}