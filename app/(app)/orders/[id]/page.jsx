import { PatientGuard } from "@/components/patient/PatientGuard";
import { OrderDetailScreen } from "@/components/order-detail-screen";


export const metadata = {
  title: "تتبع الطلب — MAROS",
  description: "حالة الطلب، الصيدلية، العنوان، والوقت المتوقع للوصول.",
  robots: { index: false },
};

export default async function OrderDetailPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  return (
    <PatientGuard>
      <OrderDetailScreen id={id} confirmed={sp?.confirmed === "true" || sp?.confirmed === true} />
    </PatientGuard>
  );
}
