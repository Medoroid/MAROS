import { Suspense } from "react";
import NotificationsClientWrapper from "./NotificationsClientWrapper";

export default function PatientNotificationsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">جاري التحميل...</div>}>
      <NotificationsClientWrapper />
    </Suspense>
  );
}