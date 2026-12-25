"use client";

import { ClientOnly } from "@/components/ClientOnly";
import { LoadingState } from "@/components/ui";
import OrderDetailsClient from "./OrderDetailsClient";

export default function OrderDetailsClientWrapper() {
  return (
    <ClientOnly fallback={<LoadingState message="جاري تحميل تفاصيل الطلب..." />}>
      <OrderDetailsClient />
    </ClientOnly>
  );
}