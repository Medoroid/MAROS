"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Btn, Empty, Page, PageTitle } from "@/components/maros";
import { egp, getPharmacy, n } from "@/lib/data";
import { statusLabel, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const fmt = new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });

/** Orders list — ported from the reference template (src/routes/orders.tsx). */
export function OrdersScreen() {
  const { orders, ready } = useStore();

  if (!ready)
    return (
      <Page>
        <div className="h-40 animate-pulse rounded-lg bg-muted" />
      </Page>
    );

  return (
    <Page className="max-w-3xl">
      <PageTitle title="طلباتي" />
      {orders.length === 0 ? (
        <Empty
          title="لسه معملتش طلبات"
          body="أول ما تطلب، هتلاقي طلباتك هنا وتقدر تتابعها أو تعيد طلبها."
          action={
            <Link href="/search">
              <Btn>ابدأ أول طلب</Btn>
            </Link>
          }
        />
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`} className="surface flex items-center gap-3 p-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <b dir="ltr" className="text-navy">
                      {o.id}
                    </b>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[11px] font-semibold",
                        o.status === "delivered" ? "bg-muted text-muted-foreground" : "bg-soft-teal text-accent-foreground",
                      )}
                    >
                      {statusLabel[o.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {getPharmacy(o.pharmacyId)?.name} · {n(o.lines.reduce((t, l) => t + l.qty, 0))} منتج ·{" "}
                    {fmt.format(new Date(o.createdAt))}
                  </p>
                </div>
                <span className="tabular font-bold text-navy">{egp(o.total)}</span>
                <ChevronLeft className="size-4 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
