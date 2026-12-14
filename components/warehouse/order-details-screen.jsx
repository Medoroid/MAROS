"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock3, FileText, MapPin, Phone, Warehouse, X } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount, formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { STATUS_LABEL } from "@/lib/pharmacist/utils/order-status";
import { useWarehouse } from "./warehouse-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashField,
  DashMoney,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashStatus,
  DashTable,
  DashTextarea,
} from "@/components/dashboard/ui";

const ACTION_NOTES = {
  under_review: "سيُسجَّل أن المخزن بدأ مراجعة الطلب في سجل الحالات.",
  accepted: "عند القبول تُحجز الكميات من المخزون المتاح (وليس خصمها)، ثم تُخصم فعليًا عند تأكيد التسليم.",
  rejected: "الرفض نهائي في هذا النموذج ولا يمكن بعد الرفض بدء التجهيز. يجب توضيح السبب للصيدلية.",
  preparing: "الكميات محجوزة بالفعل؛ بدء التجهيز لا يغيّر رصيد المخزون.",
  ready: "سيصبح الطلب جاهزًا للتسليم، وتظل الكميات محجوزة.",
  completed: "تأكيد التسليم يخصم الكميات المحجوزة من المخزون ويسجّل حركة بيع/تسليم.",
};

function DecisionDialog({ order, action, busy, error, reason, setReason, onClose, onConfirm }) {
  if (!action) return null;
  const requiresReason = Boolean(action.requiresReason);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="decision-title" className="w-full max-w-md border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="decision-title" className="text-base font-bold text-navy">{action.label}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{order.orderNumber} — {order.pharmacy?.name}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="grid size-8 place-items-center rounded border hover:bg-muted">
            <X className="size-4" />
          </button>
        </div>
        <DashNotice tone={action.status === "rejected" || action.status === "completed" ? "warning" : "blue"} className="mt-4">
          {ACTION_NOTES[action.status] ?? "سيتم تسجيل انتقال الحالة في سجل الطلب وإنشاء إشعار للصيدلية."}
          <br />
          {requiresReason
            ? "سبب الرفض إلزامي وسيظهر للصيدلية في سجل الطلب والإشعار."
            : "سيُنشأ إشعار للصيدلية بعد نجاح العملية."}
        </DashNotice>
        {requiresReason && (
          <div className="mt-4">
            <DashField label="سبب الرفض (إلزامي)" error={error && error.includes("سبب") ? error : undefined}>
              <DashTextarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="مثال: الكمية المطلوبة غير متوفرة حاليًا"
                autoFocus
                maxLength={300}
              />
            </DashField>
          </div>
        )}
        {error && !(requiresReason && error.includes("سبب")) && (
          <p role="alert" className="mt-3 rounded border border-destructive/30 bg-soft-error px-3 py-2 text-xs font-semibold text-destructive">{error}</p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>إلغاء</DashButton>
          <DashButton
            type="button"
            variant={action.status === "rejected" ? "danger" : action.status === "accepted" ? "teal" : "primary"}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? "جارٍ التنفيذ…" : requiresReason ? "تأكيد الرفض" : "تأكيد"}
          </DashButton>
        </div>
      </div>
    </div>
  );
}

export function WarehouseOrderDetailsScreen() {
  const { id } = useParams();
  const { service, refreshNotifications } = useWarehouse();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getOrder(id), `warehouse-order-${id}`);
  const [action, setAction] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  function openAction(next) {
    setAction(next);
    setReason("");
    setActionError(null);
  }

  async function confirm() {
    if (!action) return;
    setBusy(true);
    setActionError(null);
    try {
      await service.updateOrderStatus(data.id, action.status, { reason });
      await refreshNotifications();
      reload();
      setAction(null);
      setReason("");
      toast.success(`تم تحديث الطلب إلى «${STATUS_LABEL[action.status]}» وإنشاء إشعار للصيدلية.`);
    } catch (err) {
      setActionError(err?.message ?? "تعذّر تنفيذ قرار المخزن.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <>
        <DashPageHead title={tr("تفاصيل طلب الشراء", "Purchase order details")} />
        <DashPanel><DashRowsSkeleton rows={6} /></DashPanel>
      </>
    );
  }

  if (error || !data) {
    return (
      <DashEmpty
        title={tr("الطلب غير موجود", "Order not found")}
        body={error ?? tr("ربما المعرّف غير صحيح أو الطلب تابع لمخزن آخر.", "The id may be invalid or the order belongs to another warehouse.")}
        action={<DashButton as="link" href="/warehouse/orders">{tr("كل الطلبات", "All orders")}</DashButton>}
      />
    );
  }

  return (
    <>
      <DashPageHead
        title={`${tr("تفاصيل الطلب", "Order")} ${data.orderNumber}`}
        subtitle={`${tr("أُنشئ في", "Created")} ${formatDate(data.createdAt)} — ${tr("بيانات تجريبية", "demo data")}`}
        breadcrumbs={[
          { label: tr("لوحة المخزن", "Warehouse overview"), href: "/warehouse/dashboard" },
          { label: tr("طلبات الشراء", "Purchase orders"), href: "/warehouse/orders" },
          { label: data.orderNumber },
        ]}
        action={<Link href="/warehouse/orders" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> {tr("رجوع للطلبات", "Back to orders")}</Link>}
      />

      <div className="grid min-w-0 gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_330px]">
        <div className="min-w-0 space-y-5">
          <DashPanel title={tr("ملخص الطلب", "Order summary")} action={<DashStatus status={data.status} />}>
            <dl className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
              <div><dt className="text-[10px] text-muted-foreground">{tr("المخزن", "Warehouse")}</dt><dd className="mt-1 text-xs font-bold text-navy">{data.warehouse?.name}</dd></div>
              <div><dt className="text-[10px] text-muted-foreground">{tr("عدد الأصناف", "Items")}</dt><dd className="tabular mt-1 text-xs font-bold text-navy">{formatCount(data.itemCount)}</dd></div>
              <div><dt className="text-[10px] text-muted-foreground">{tr("إجمالي الكمية", "Total quantity")}</dt><dd className="tabular mt-1 text-xs font-bold text-navy">{formatCount(data.totalQuantity)}</dd></div>
              <div><dt className="text-[10px] text-muted-foreground">{tr("إجمالي القيمة", "Total value")}</dt><dd className="mt-1 text-xs font-bold text-navy">{formatMoney(data.total)}</dd></div>
            </dl>
            <div className="grid gap-4 border-t p-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-bold text-navy">{tr("بيانات الصيدلية", "Pharmacy details")}</p>
                <p className="text-xs font-semibold text-navy">{data.pharmacy?.name}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{data.pharmacy?.pharmacistName}</p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground" dir="ltr"><Phone className="size-3" /> {data.pharmacy?.phone}</p>
                <p className="mt-1 flex items-start gap-1 text-[11px] text-muted-foreground"><MapPin className="mt-0.5 size-3 shrink-0" /> {data.pharmacy?.address}</p>
              </div>
              <div>
                <p className="mb-2 text-xs font-bold text-navy">{tr("بيانات المخزن", "Warehouse details")}</p>
                <p className="text-xs font-semibold text-navy">{data.warehouse?.name}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{data.warehouse?.area}</p>
                <p className="mt-1 text-[11px] text-muted-foreground" dir="ltr">{data.warehouse?.email}</p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground" dir="ltr"><Warehouse className="size-3" /> {data.warehouseId}</p>
              </div>
            </div>
            {data.notes && (
              <div className="border-t p-4">
                <p className="mb-1 text-xs font-bold text-navy">{tr("ملاحظات الصيدلية", "Pharmacy notes")}</p>
                <p className="rounded bg-muted/50 px-3 py-2 text-xs leading-6 text-muted-foreground">{data.notes}</p>
              </div>
            )}
          </DashPanel>

          <DashPanel
            title={tr("أصناف الطلب", "Order items")}
            subtitle={tr("الأسعار والخصومات المحفوظة وقت إنشاء الطلب — لا تتأثر بتعديل العروض الحالية.", "Prices and discounts snapshot at creation — unaffected by later offer edits.")}
          >
            <DashTable headers={[tr("الدواء", "Medicine"), tr("سعر الوحدة", "Unit price"), tr("الكمية", "Qty"), tr("الخصم", "Discount"), tr("مجموع الصنف", "Line total")]} minWidth={640}>
              {data.items.map((item, index) => (
                <tr key={`${item.offerId}-${index}`}>
                  <td className="px-3 py-3">
                    <span className="block font-bold text-navy">{item.medicine?.nameAr ?? item.medicineId}</span>
                    <span className="block text-[10px] text-muted-foreground" dir="ltr">{item.medicine?.name} · {item.medicine?.strength} · {item.medicine?.form}</span>
                  </td>
                  <td className="px-3 py-3"><DashMoney value={item.unitPrice} /></td>
                  <td className="tabular px-3 py-3">{formatCount(item.quantity)}</td>
                  <td className="px-3 py-3">{item.discount ? <DashBadge tone="teal">{`${item.discount}%`}</DashBadge> : "—"}</td>
                  <td className="px-3 py-3"><DashMoney value={item.lineTotal} strong /></td>
                </tr>
              ))}
            </DashTable>
            <dl className="ms-auto grid max-w-sm gap-2 border-t px-4 py-3 text-xs">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">{tr("الإجمالي قبل الخصم", "Subtotal")}</dt><dd><DashMoney value={data.subtotal} /></dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">{tr("إجمالي الخصم", "Discount total")}</dt><dd><DashMoney value={data.discountTotal} /></dd></div>
              <div className="flex justify-between gap-3 border-t pt-2"><dt className="font-bold text-navy">{tr("الإجمالي", "Total")}</dt><dd><DashMoney value={data.total} strong /></dd></div>
            </dl>
          </DashPanel>

          <DashPanel title={tr("سجل الحالات والتتبع", "Status timeline")} subtitle={tr("كل تغيير حالة يسجل حدثًا دائمًا مع وقته وملاحظته.", "Every status change appends a permanent event with time and note.")}>
            <ol className="space-y-0 p-4">
              {data.statusHistory.map((event, index) => (
                <li key={`${event.at}-${event.status}-${index}`} className="relative flex gap-3 pb-5 last:pb-0">
                  {index < data.statusHistory.length - 1 && <span className="absolute start-[9px] top-5 h-full w-px bg-border" aria-hidden="true" />}
                  <span className={`relative z-10 mt-0.5 grid size-[19px] shrink-0 place-items-center rounded-full border-2 bg-card ${index === data.statusHistory.length - 1 ? "border-teal" : "border-muted-foreground/30"}`}>
                    <span className={`size-1.5 rounded-full ${index === data.statusHistory.length - 1 ? "bg-teal" : "bg-muted-foreground/40"}`} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-navy">{STATUS_LABEL[event.status] ?? event.status}</p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDate(event.at)} · {event.actor === "warehouse" ? tr("قرار المخزن", "Warehouse") : tr("المحاكاة", "Simulation")}</p>
                    {event.note && <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{event.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </DashPanel>
        </div>

        <aside className="min-w-0 space-y-5">
          <DashPanel title={tr("قرار المخزن", "Warehouse decision")}>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">{tr("الحالة الحالية", "Current status")}</span>
                <DashStatus status={data.status} />
              </div>
              {data.actions.length === 0 ? (
                <p className="rounded border bg-muted/40 px-3 py-3 text-xs leading-5 text-muted-foreground">
                  {tr(
                    "لا توجد إجراءات متاحة لهذه الحالة. الانتقالات غير المسموحة مرفوضة داخل الخدمة أيضًا، وليس فقط في الواجهة.",
                    "No actions are available for this status. Illegal transitions are rejected in the service layer, not only in the UI.",
                  )}
                </p>
              ) : (
                <div className="space-y-2">
                  {data.actions.map((nextAction) => (
                    <DashButton
                      key={nextAction.status}
                      type="button"
                      variant={nextAction.variant}
                      className="w-full"
                      onClick={() => openAction(nextAction)}
                      disabled={busy}
                    >
                      {nextAction.label}
                    </DashButton>
                  ))}
                </div>
              )}
              <p className="flex items-start gap-1.5 text-[10px] leading-5 text-muted-foreground">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" />
                {tr(
                  "القبول يتحقق من الكميات المتاحة ويحجزها. تأكيد التسليم يخصمها ويسجل حركة مخزون. التكرار محمي داخل الخدمة.",
                  "Acceptance checks and reserves stock. Delivery confirmation consumes it and records a movement. Duplicate operations are blocked in the service.",
                )}
              </p>
            </div>
          </DashPanel>

          <DashPanel title={tr("بيانات الحفظ", "Record metadata")}>
            <dl className="divide-y text-xs">
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("تاريخ الإنشاء", "Created")}</dt><dd>{formatDate(data.createdAt)}</dd></div>
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("آخر تحديث", "Updated")}</dt><dd>{formatDate(data.updatedAt)}</dd></div>
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("مصدر الطلب", "Source")}</dt><dd>{tr("بوابة الصيدلي", "Pharmacist portal")}</dd></div>
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("نوع المستند", "Record")}</dt><dd className="font-brand text-[10px]">{data.id}</dd></div>
            </dl>
          </DashPanel>

          <DashNotice tone="blue">
            {tr(
              "الطلب يُحدَّث في نفس مساحة بيانات الصيدلي (maros-pharmacist-v1) مع سجل حالات وإشعار. لا تُعدَّل الأسعار التاريخية.",
              "The order is updated in the same pharmacist namespace (maros-pharmacist-v1) with history and a notification. Historical prices are never recomputed.",
            )}
          </DashNotice>
        </aside>
      </div>

      <DecisionDialog
        order={data}
        action={action}
        busy={busy}
        error={actionError}
        reason={reason}
        setReason={setReason}
        onClose={() => !busy && setAction(null)}
        onConfirm={confirm}
      />
    </>
  );
}
