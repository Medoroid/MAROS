"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Card, CardContent } from "@/components/ui";
import { Badge, EmptyState, Skeleton } from "@/components/ui";
import { egp, n } from "@/lib/data";
import { getPharmacy } from "@/data/mock";
import { statusMeta } from "@/lib/patient-orders/status";
import { mockPatientService } from "@/services/mock/patient.service";

const FILTERS = [
  { id: "", label: "الكل" },
  { id: "active", label: "النشطة" },
  { id: "delivered", label: "المكتملة" },
  { id: "cancelled", label: "الملغاة" },
];

export default function OrdersClient() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    mockPatientService
      .getOrders({ limit: 100 })
      .then((result) => active && setOrders(result.data))
      .catch(() => active && toast.error("تعذر تحميل الطلبات"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const filtered = orders.filter((order) => {
    if (filter === "active" && !["awaiting_rx", "received", "preparing", "out"].includes(order.status)) return false;
    if (filter === "delivered" && order.status !== "delivered") return false;
    if (filter === "cancelled" && !["cancelled", "rejected"].includes(order.status)) return false;
    if (!query.trim()) return true;
    const pharmacy = getPharmacy(order.pharmacyId);
    const haystack = `${order.orderNumber} ${pharmacy?.name || ""} ${(order.itemSnapshots || []).map((item) => item.nameAr).join(" ")}`;
    return haystack.toLowerCase().includes(query.trim().toLowerCase());
  });

  if (loading) return <OrdersSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">طلباتي</h1>
        <p className="mt-1 text-sm text-muted-foreground">تابع طلباتك التجريبية من لحظة الإنشاء حتى التسليم.</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1 rounded-xl border bg-card p-1">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${filter === item.id ? "bg-navy text-white" : "text-muted-foreground hover:bg-muted"}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="relative sm:w-72">
          <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث برقم الطلب أو الصيدلية" className="h-10 w-full rounded-lg border bg-background ps-9 pe-3 text-sm outline-none focus:border-teal" />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          illustration="orders"
          title={orders.length ? "لا توجد طلبات مطابقة" : "لا توجد طلبات بعد"}
          description={orders.length ? "جرّب تغيير الفلتر أو كلمة البحث." : "ابدأ باختيار دواء من البحث ثم أضفه إلى السلة وأكمل الطلب."}
          action={{ label: "ابحث عن دواء", onClick: () => router.push("/patient/medicines"), variant: "primary" }}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const meta = statusMeta(order.status);
            const pharmacy = getPharmacy(order.pharmacyId);
            const firstItems = (order.itemSnapshots || []).slice(0, 2).map((item) => item.nameAr).join("، ");
            return (
              <Card key={order.id}>
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-navy" dir="ltr">{order.orderNumber}</span>
                        <Badge variant={meta.variant} size="sm">{meta.label}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{pharmacy?.name || "صيدلية تجريبية"} • {new Date(order.createdAt).toLocaleDateString("ar-EG", { day: "numeric", month: "long", year: "numeric" })}</p>
                      <p className="mt-2 line-clamp-1 text-sm">{firstItems || "أدوية متنوعة"}{order.items?.length > 2 ? ` +${n(order.items.length - 2)}` : ""}</p>
                    </div>
                    <div className="text-end">
                      <p className="font-bold text-teal">{egp(order.total)}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{n(order.items?.length || 0)} صنف</p>
                      <Button size="sm" variant="ghost" className="mt-2 gap-1 px-2" asChild>
                        <Link href={`/patient/orders/${order.id}`}>التفاصيل <ArrowLeft className="size-3.5" /></Link>
                      </Button>
                    </div>
                  </div>
                  {order.status === "out" && (
                    <div className="mt-3 flex items-center gap-2 rounded-lg bg-teal/10 px-3 py-2 text-xs font-semibold text-teal">
                      <Truck className="size-4" /> طلبك في الطريق إليك
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function OrdersSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-12 w-full" />
      {[0, 1, 2].map((item) => <Skeleton key={item} className="h-32 w-full" />)}
    </div>
  );
}
