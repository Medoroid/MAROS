import { Suspense } from "react";
import { LoadingState } from "@/components/ui";
import OrderDetailsClientWrapper from "./OrderDetailsClientWrapper";

export const metadata = { title: "تفاصيل الطلب — بوابة المريض" };

// Provide a dummy static param for build-time validation with cacheComponents
export async function generateStaticParams() {
  return [{ id: "build-time-dummy" }];
}

export default function PatientOrderDetailsPage() {
  return (
    <Suspense fallback={<LoadingState message="جاري تحميل تفاصيل الطلب..." />}>
      <OrderDetailsClientWrapper />
    </Suspense>
  );
}
