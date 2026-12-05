"use client";

import { useState } from "react";
import Link from "next/link";
import { ClipboardList, Search } from "lucide-react";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { ORDER_STATUSES, STATUS_LABEL } from "@/lib/pharmacist/utils/order-status";
import { formatCount, formatDate } from "@/lib/pharmacist/utils/pricing";
import { PhButton, PhEmpty, PhField, PhInput, PhMoney, PhPageHead, PhPanel, PhRowsSkeleton, PhSelect, PhStatusBadge, PhTable } from "./ui";

const PAGE_SIZE = 6;

export function OrdersScreen() {
  const { service } = usePharmacist();
  const [filters, setFilters] = useState({ q: "", warehouseId: "", status: "", sort: "date" });
  const [visible, setVisible] = useState(PAGE_SIZE);
  const warehouses = useAsyncData(() => service.getWarehouses(), "orders-warehouses");
  const orders = useAsyncData(() => service.getOrders(filters), JSON.stringify(filters));
  const set = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setVisible(PAGE_SIZE);
  };

  const rows = orders.data ?? [];
  const sorted = filters.sort === "total" ? [...rows].sort((a, b) => b.total - a.total) : rows;
  const shown = sorted.slice(0, visible);

  return (
    <>
      <PhPageHead
        title="طلبات التوريد"
        subtitle="كل طلبات الصيدلية إلى المخازن — سجل محلي قابل للتصفية والمراجعة."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "طلبات التوريد" }]}
        action={<PhButton as="link" href="/pharmacist/purchase-cart" size="sm">طلب توريد جديد</PhButton>}
      />

      <PhPanel title="تصفية الطلبات">
        <div className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-4">
          <PhField label="رقم الطلب">
            <PhInput value={filters.q} onChange={(e) => set("q", e.target.value)} placeholder="PO-4801" aria-label="بحث برقم الطلب" />
          </PhField>
          <PhField label="المخزن">
            <PhSelect value={filters.warehouseId} onChange={(e) => set("warehouseId", e.target.value)}>
              <option value="">كل المخازن</option>
              {warehouses.data?.map((w) => <option key={w.id} value={w.id}>{w.nameAr}</option>)}
            </PhSelect>
          </PhField>
          <PhField label="الحالة">
            <PhSelect value={filters.status} onChange={(e) => set("status", e.target.value)}>
              <option value="">كل الحالات</option>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </PhSelect>
          </PhField>
          <PhField label="الترتيب">
            <PhSelect value={filters.sort} onChange={(e) => set("sort", e.target.value)}>
              <option value="date">الأحدث أولًا</option>
              <option value="total">الأعلى قيمة</option>
            </PhSelect>
          </PhField>
        </div>
      </PhPanel>

      <div className="mt-5">
        <PhPanel title={`الطلبات (${formatCount(rows.length)})`} subtitle="البيانات والحالات وهمية للعرض">
          {orders.loading ? (
            <PhRowsSkeleton rows={5} />
          ) : orders.error ? (
            <PhEmpty title="تعذّر تحميل الطلبات" body={orders.error} action={<PhButton onClick={orders.reload}>إعادة المحاولة</PhButton>} />
          ) : rows.length === 0 ? (
            <PhEmpty title="لا توجد طلبات مطابقة" body="غيّر عوامل التصفية أو أنشئ طلب توريد جديدًا." action={<PhButton variant="outline" onClick={() => setFilters({ q: "", warehouseId: "", status: "", sort: "date" })}><Search className="size-3.5" /> مسح التصفية</PhButton>} />
          ) : (
            <>
              <PhTable headers={["رقم الطلب", "المخزن", "تاريخ الإنشاء", "الأصناف", "الإجمالي", "الحالة", "آخر تحديث", ""]}>
                {shown.map((o) => (
                  <tr key={o.id} className="hover:bg-muted/40">
                    <td className="px-3 py-3"><Link href={`/pharmacist/orders/${o.id}`} className="tabular font-bold text-navy hover:underline">{o.orderNumber}</Link></td>
                    <td className="px-3 py-3 text-xs">{o.warehouse?.nameAr ?? "—"}</td>
                    <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(o.createdAt)}</td>
                    <td className="tabular px-3 py-3">{formatCount(o.items.length)}</td>
                    <td className="px-3 py-3"><PhMoney value={o.total} strong /></td>
                    <td className="px-3 py-3"><PhStatusBadge status={o.status} /></td>
                    <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(o.updatedAt)}</td>
                    <td className="px-3 py-3"><Link href={`/pharmacist/orders/${o.id}`} className="text-xs font-bold text-brand-blue hover:underline">تفاصيل</Link></td>
                  </tr>
                ))}
              </PhTable>
              {visible < rows.length && (
                <div className="border-t p-3 text-center">
                  <PhButton variant="outline" size="sm" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                    عرض المزيد ({formatCount(rows.length - visible)} متبقٍ)
                  </PhButton>
                </div>
              )}
            </>
          )}
        </PhPanel>
      </div>

      <p className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
        <ClipboardList className="size-3.5" /> سجل الطلبات هذا منفصل عن طلبات المرضى ولا يمثل معاملات حقيقية.
      </p>
    </>
  );
}
