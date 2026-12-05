"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { StatusTimeline } from "./status-timeline";
import { nextStatuses, STATUS_LABEL } from "@/lib/pharmacist/utils/order-status";
import { formatCount, formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { PhBadge, PhButton, PhEmpty, PhMoney, PhNotice, PhPageHead, PhPanel, PhRowsSkeleton, PhStatusBadge, PhTable } from "./ui";

export function OrderDetailsScreen() {
  const { id } = useParams();
  const { service, refreshNotifications } = usePharmacist();
  const { data, loading, error, reload } = useAsyncData(() => service.getOrderById(id), `order-${id}`);
  const profile = useAsyncData(() => service.getProfile(), "order-profile");
  const [pendingStatus, setPendingStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  async function applyStatus(status) {
    setBusy(true);
    try {
      await service.updateOrderStatus(data.id, status);
      await refreshNotifications();
      reload();
      setPendingStatus(null);
      toast.success(`تم تحديث الحالة إلى «${STATUS_LABEL[status]}» في المحاكاة.`);
    } catch (err) {
      toast.error(err?.message ?? "تعذّر تغيير الحالة.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <>
        <PhPageHead title="تفاصيل طلب التوريد" breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "طلبات التوريد", href: "/pharmacist/orders" }, { label: "التفاصيل" }]} />
        <PhPanel><PhRowsSkeleton rows={5} /></PhPanel>
      </>
    );
  }
  if (error || !data) {
    return <PhEmpty title="الطلب غير موجود" body={error ?? "ربما حُذف الطلب أو المعرّف غير صحيح."} action={<PhButton as="link" href="/pharmacist/orders">كل الطلبات</PhButton>} />;
  }

  const transitions = nextStatuses(data.status);
  const destructive = ["cancelled", "rejected"].includes(pendingStatus);

  return (
    <>
      <PhPageHead
        title={`تفاصيل الطلب ${data.orderNumber}`}
        subtitle={`منشأ بتاريخ ${formatDate(data.createdAt)} — بيانات وهمية`}
        breadcrumbs={[
          { label: "بوابة الصيدلي", href: "/pharmacist/dashboard" },
          { label: "طلبات التوريد", href: "/pharmacist/orders" },
          { label: data.orderNumber },
        ]}
        action={<Link href="/pharmacist/orders" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> رجوع للطلبات</Link>}
      />

      <div className="grid gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <PhPanel title="الأصناف" subtitle={`${formatCount(data.items.length)} صنفًا بأسعار محفوظة وقت الإنشاء`}>
            <PhTable headers={["الدواء", "سعر الوحدة", "الكمية", "الخصم", "مجموع الصنف"]}>
              {data.items.map((item, i) => (
                <tr key={`${item.offerId}-${i}`}>
                  <td className="px-3 py-3">
                    <span className="block font-bold text-navy">{item.medicine?.nameAr ?? item.medicineId}</span>
                    <span dir="ltr" className="block text-[11px] text-muted-foreground">{item.medicine?.name}</span>
                  </td>
                  <td className="px-3 py-3"><PhMoney value={item.unitPrice} /></td>
                  <td className="tabular px-3 py-3">{formatCount(item.quantity)}</td>
                  <td className="px-3 py-3">{item.discount ? <PhBadge tone="teal">{item.discount}%</PhBadge> : "—"}</td>
                  <td className="px-3 py-3"><PhMoney value={item.lineTotal} strong /></td>
                </tr>
              ))}
            </PhTable>
            <dl className="divide-y border-t px-4 py-2 text-xs">
              <div className="flex justify-between py-2.5"><dt className="text-muted-foreground">المجموع قبل الخصم</dt><dd className="tabular"><PhMoney value={data.subtotal} /></dd></div>
              <div className="flex justify-between py-2.5"><dt className="text-muted-foreground">إجمالي الخصم</dt><dd className="tabular text-success">− {formatMoney(data.discountTotal)}</dd></div>
              <div className="flex justify-between py-3 text-sm font-bold text-navy"><dt>الإجمالي</dt><dd className="tabular"><PhMoney value={data.total} strong /></dd></div>
            </dl>
          </PhPanel>

          <PhPanel title="الملاحظات" subtitle="ملاحظة داخلية محفوظة محليًا">
            <p className="px-4 py-4 text-xs leading-6 text-muted-foreground">{data.notes || "لا توجد ملاحظات."}</p>
          </PhPanel>
        </div>

        <div className="space-y-5">
          <PhPanel title="الحالة الحالية">
            <div className="flex items-center justify-between p-4">
              <PhStatusBadge status={data.status} />
              <span className="text-[11px] text-muted-foreground">آخر تحديث: {formatDate(data.updatedAt)}</span>
            </div>
            <div className="border-t p-4">
              <p className="mb-3 text-xs font-bold text-navy">سجل الحالات (محاكاة)</p>
              <StatusTimeline history={data.statusHistory} />
            </div>
            <div className="border-t p-4">
              <p className="mb-2 text-xs font-bold text-navy">تغيير الحالة التجريبي</p>
              {transitions.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">لا توجد انتقالات متاحة من الحالة الحالية.</p>
              ) : pendingStatus ? (
                <div className="space-y-2" role="group" aria-label="تأكيد تغيير الحالة">
                  <p role="alert" className="rounded border border-warning/30 bg-soft-warning px-2 py-2 text-[11px] font-semibold text-warning">
                    {destructive ? "تأكيد إجراء نهائي: " : ""}تحريك الطلب إلى «{STATUS_LABEL[pendingStatus]}» في المحاكاة؟
                  </p>
                  <div className="flex gap-2">
                    <PhButton size="sm" variant={destructive ? "danger" : "primary"} disabled={busy} onClick={() => applyStatus(pendingStatus)}>
                      {busy ? "جاري…" : "تأكيد"}
                    </PhButton>
                    <PhButton size="sm" variant="outline" onClick={() => setPendingStatus(null)}>إلغاء</PhButton>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {transitions.map((s) => (
                    <PhButton key={s} size="sm" variant={["cancelled", "rejected"].includes(s) ? "outline" : "teal"} onClick={() => setPendingStatus(s)}>
                      {STATUS_LABEL[s]}
                    </PhButton>
                  ))}
                </div>
              )}
            </div>
          </PhPanel>

          <PhPanel title="الطرفان">
            <dl className="divide-y px-4 py-2 text-xs">
              <div className="py-2.5"><dt className="text-muted-foreground">المخزن</dt><dd className="mt-0.5 font-bold text-navy">{data.warehouse?.nameAr}</dd><dd className="text-[11px] text-muted-foreground">{data.warehouse?.area} · {data.warehouse?.phone}</dd></div>
              <div className="py-2.5"><dt className="text-muted-foreground">الصيدلية</dt><dd className="mt-0.5 font-bold text-navy">{profile.data?.name}</dd><dd className="text-[11px] text-muted-foreground">{profile.data?.phone}</dd></div>
            </dl>
          </PhPanel>

          <PhNotice tone="warning">
            تغيير الحالة محاكاة محلية صريحة؛ لا يوجد مخزن يستلم الطلب ولا إشعار حقيقي.
          </PhNotice>
          <p className="flex items-center gap-2 text-[11px] text-muted-foreground"><ClipboardList className="size-3.5" /> لا يمكن الإلغاء بعد الاكتمال أو الرفض.</p>
        </div>
      </div>
    </>
  );
}
