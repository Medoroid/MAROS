"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Empty, Page, PageTitle } from "@/components/maros";
import { getPharmacy } from "@/lib/data";
import { statusLabel, useStore } from "@/lib/store";

/** Notifications — derived from local order states (documented limitation):
 *  one item per order, text follows the order's current status, and "unread"
 *  means the status changed since this screen was last opened. There is no
 *  push channel and no server events (PRD §4J/§12). */
export function NotificationsScreen() {
  const { orders, ready, seen, markNotificationsSeen } = useStore();

  useEffect(() => {
    if (!ready) return;
    // Deferred "mark as read" once the list is actually shown on screen.
    const timer = window.setTimeout(() => markNotificationsSeen(), 400);
    return () => window.clearTimeout(timer);
  }, [ready, markNotificationsSeen]);

  if (!ready)
    return (
      <Page className="max-w-2xl">
        <div className="h-40 animate-pulse rounded-lg bg-muted" />
      </Page>
    );

  return (
    <Page className="max-w-2xl">
      <PageTitle title="الإشعارات" back />
      {orders.length === 0 ? (
        <Empty title="مفيش إشعارات" body="هنبلغك هنا بكل تحديث في طلباتك." />
      ) : (
        <ul className="surface divide-y p-0">
          {orders.map((o) => {
            const unread = seen[o.id] !== o.status;
            return (
              <li key={o.id}>
                <Link href={`/orders/${o.id}`} className="block p-4 hover:bg-muted">
                  <p className="flex items-center gap-2 font-semibold text-navy">
                    {unread && <span className="size-2 shrink-0 rounded-full bg-teal" aria-hidden="true" />}
                    {statusLabel[o.status]}
                    {unread && <span className="sr-only">(تحديث جديد)</span>}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    طلب <span dir="ltr">{o.id}</span> من {getPharmacy(o.pharmacyId)?.name}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-center text-xs text-muted-foreground">
        الإشعارات هنا مشتقة من حالة طلباتك على الجهاز ده — مفيش إشعارات Push في النسخة التجريبية.
      </p>
    </Page>
  );
}
