import { PatientGuard } from "@/components/patient/PatientGuard";
import { CheckoutScreen } from "@/components/checkout-screen";

export const metadata = {
  title: "إتمام الطلب — MAROS",
  description: "راجع الطلب والعنوان وطريقة الدفع قبل التأكيد.",
};

export default function CheckoutPage() {
  return (
    <PatientGuard>
      <CheckoutScreen />
    </PatientGuard>
  );
}
