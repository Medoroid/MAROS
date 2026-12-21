import { PatientGuard } from "@/components/patient/PatientGuard";
import { CartScreen } from "@/components/cart-screen";

export const metadata = {
  title: "السلة — MAROS",
  description: "راجع الأدوية والكميات ورسوم التوصيل قبل إتمام الطلب.",
};

export default function CartPage() {
  return (
    <PatientGuard>
      <CartScreen />
    </PatientGuard>
  );
}
