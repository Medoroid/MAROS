"use client";

import { ClientOnly } from "@/components/ClientOnly";
import { OrderDetailsSkeleton } from "./OrderDetailsClient";
import OrderDetailsClient from "./OrderDetailsClient";

export default function OrderDetailsClientWrapper() {
  return (
    <ClientOnly fallback={<OrderDetailsSkeleton />}>
      <OrderDetailsClient />
    </ClientOnly>
  );
}