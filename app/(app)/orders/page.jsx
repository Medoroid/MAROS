import { PatientGuard } from "@/components/patient/PatientGuard";
import { OrdersScreen } from "@/components/orders-screen";

export const metadata = {
  title: "طلباتي — MAROS",
  description: "كل طلباتك السابقة والحالية، مع التتبع وإعادة الطلب.",
};

export default function OrdersPage() {
  return (
    <PatientGuard>
      <OrdersScreen />
    </PatientGuard>
  );
}
