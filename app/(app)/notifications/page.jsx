import { PatientGuard } from "@/components/patient/PatientGuard";
import { NotificationsScreen } from "@/components/notifications-screen";

export const metadata = {
  title: "الإشعارات — MAROS",
  description: "تحديثات طلباتك وحالة التوصيل.",
};

export default function NotificationsPage() {
  return (
    <PatientGuard>
      <NotificationsScreen />
    </PatientGuard>
  );
}
