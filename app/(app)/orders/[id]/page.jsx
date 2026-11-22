import { OrderDetailScreen } from "@/components/order-detail-screen";

export const instant = false; // cacheComponents: this route reads request params/searchParams.

export const metadata = {
  title: "تتبع الطلب — MAROS",
  description: "حالة الطلب، الصيدلية، العنوان، والوقت المتوقع للوصول.",
  robots: { index: false },
};

export default async function OrderDetailPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  return <OrderDetailScreen id={id} confirmed={sp?.confirmed === "true" || sp?.confirmed === true} />;
}
