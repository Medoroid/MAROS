"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Eye, Plus, Search, Truck, X } from "lucide-react";
import { toast } from "sonner";
import { useWarehouse } from "./warehouse-provider";
import { getMockWarehouseService, MockWarehouseService } from "@/lib/warehouse/mock-warehouse-service";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount, formatDate } from "@/lib/pharmacist/utils/pricing";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashField,
  DashInput,
  DashMoney,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
  DashTable,
} from "@/components/dashboard/ui";

const SHIPMENT_STATUS = {
  pending: { label: "قيد الانتظار", tone: "muted" },
  ready_to_ship: { label: "جاهز للشحن", tone: "blue" },
  shipped: { label: "تم الشحن", tone: "blue" },
  in_transit: { label: "في الطريق", tone: "warning" },
  delivered: { label: "تم التسليم", tone: "teal" },
  cancelled: { label: "ملغاة", tone: "error" },
};

const NEXT_STATUS_ACTION = {
  pending: { status: "ready_to_ship", label: "تجهيز للشحن", variant: "primary" },
  ready_to_ship: { status: "shipped", label: "تأكيد الشحن", variant: "primary" },
  shipped: { status: "delivered", label: "تأكيد التسليم", variant: "teal" },
  in_transit: { status: "delivered", label: "تأكيد التسليم", variant: "teal" },
};

export function WarehouseShipmentsScreen() {
  const { service: ctxService } = useWarehouse();
  const service = useMemo(
    () => (ctxService instanceof MockWarehouseService ? ctxService : getMockWarehouseService()),
    [ctxService],
  );

  const [filters, setFilters] = useState({ q: "", status: "" });
  const shipments = useAsyncData(() => service.getShipments(filters), `wh-shipments-${JSON.stringify(filters)}`);
  const readyOrders = useAsyncData(() => service.getReadyOrdersForShipment(), "wh-ready-orders-for-shipment");

  const [selected, setSelected] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [confirming, setConfirming] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    orderId: "",
    carrier: "أسطول التوصيل الداخلي",
    trackingNumber: "",
    estimatedDelivery: "2026-12-15",
  });

  const rows = shipments.data ?? [];
  const orderOptions = readyOrders.data ?? [];

  const reloadAll = () => {
    shipments.reload();
    readyOrders.reload();
  };

  const openDetails = async (id) => {
    try {
      const detail = await service.getShipmentById(id);
      setSelected(detail);
    } catch (error) {
      toast.error(error?.message || "تعذر تحميل تفاصيل الشحنة.");
    }
  };

  const openCreate = () => {
    const first = orderOptions.find((o) => !o.hasActiveShipment) ?? orderOptions[0];
    setForm({
      orderId: first?.orderNumber || "",
      carrier: "أسطول التوصيل الداخلي",
      trackingNumber: "",
      estimatedDelivery: "2026-12-15",
    });
    setCreateOpen(true);
  };

  const submitCreate = async (event) => {
    event.preventDefault();
    if (!form.orderId) {
      toast.error("اختر طلب شراء جاهزًا للشحن.");
      return;
    }
    setBusy(true);
    try {
      const created = await service.createShipment(form);
      toast.success(`تم إنشاء الشحنة ${created.shipmentNumber} بنجاح.`);
      setCreateOpen(false);
      reloadAll();
    } catch (error) {
      toast.error(error?.message || "تعذر إنشاء الشحنة.");
    } finally {
      setBusy(false);
    }
  };

  const applyStatusUpdate = async (shipment, nextStatus) => {
    setBusy(true);
    try {
      const updated = await service.updateShipmentStatus(shipment.id, nextStatus);
      const label = SHIPMENT_STATUS[nextStatus]?.label ?? nextStatus;
      toast.success(
        nextStatus === "delivered"
          ? `تم تسليم الشحنة ${updated.shipmentNumber} وخصم المحجوز وإضافته لمخزون الصيدلية.`
          : `تم تحديث حالة الشحنة إلى «${label}».`,
      );
      setConfirming(null);
      if (selected?.id === updated.id) setSelected(updated);
      reloadAll();
    } catch (error) {
      toast.error(error?.message || "تعذر تحديث حالة الشحنة.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="rtl">
      <DashPageHead
        title="إدارة الشحنات"
        subtitle="إنشاء وتتبع شحنات الصيدليات، وتحديث حالتها حتى التسليم وتحديث أرصدة المخزون."
        breadcrumbs={[{ label: "لوحة المخزن", href: "/warehouse/dashboard" }, { label: "الشحنات" }]}
        action={
          <DashButton size="sm" onClick={openCreate} disabled={orderOptions.length === 0}>
            <Plus className="size-4" /> إنشاء شحنة
          </DashButton>
        }
      />

      <DashPanel title="بحث وفلترة الشحنات" className="mb-4">
        <div className="grid gap-3 p-4 md:grid-cols-2">
          <DashField label="رقم الشحنة أو طلب الشراء أو الصيدلية">
            <DashInput
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="مثال: WH-SHP-1001 أو PO-4817"
            />
          </DashField>
          <DashField label="الحالة">
            <DashSelect value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              <option value="">كل الحالات</option>
              <option value="pending">قيد الانتظار</option>
              <option value="ready_to_ship">جاهز للشحن</option>
              <option value="shipped">تم الشحن</option>
              <option value="in_transit">في الطريق</option>
              <option value="delivered">تم التسليم</option>
              <option value="cancelled">ملغاة</option>
            </DashSelect>
          </DashField>
        </div>
      </DashPanel>

      <DashPanel title={`الشحنات (${formatCount(rows.length)})`}>
        {shipments.loading ? (
          <DashRowsSkeleton rows={5} />
        ) : shipments.error ? (
          <DashEmpty title="تعذّر تحميل الشحنات" body={shipments.error} action={<DashButton onClick={reloadAll}>إعادة المحاولة</DashButton>} />
        ) : rows.length === 0 ? (
          <DashEmpty
            title="لا توجد شحنات مطابقة"
            body="جرّب مسح عوامل البحث أو أنشئ شحنة جديدة لطلب جاهز للشحن."
            action={
              <DashButton variant="outline" onClick={() => setFilters({ q: "", status: "" })}>
                <Search className="size-3.5" /> مسح الفلاتر
              </DashButton>
            }
          />
        ) : (
          <DashTable headers={["رقم الشحنة", "طلب الشراء", "الصيدلية العميلة", "الحالة", "تاريخ الإنشاء", "الإجمالي", "إجراءات"]}>
            {rows.map((s) => {
              const st = SHIPMENT_STATUS[s.status] ?? SHIPMENT_STATUS.pending;
              const nextAction = NEXT_STATUS_ACTION[s.status];
              return (
                <tr key={s.id} className="hover:bg-muted/40">
                  <td className="tabular px-3 py-3 font-bold text-navy">{s.shipmentNumber}</td>
                  <td className="tabular px-3 py-3 text-xs text-brand-blue">{s.orderId}</td>
                  <td className="px-3 py-3 text-xs">{s.pharmacyName}</td>
                  <td className="px-3 py-3"><DashBadge tone={st.tone}>{st.label}</DashBadge></td>
                  <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(s.createdAt)}</td>
                  <td className="px-3 py-3"><DashMoney value={s.total} strong /></td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <DashButton size="sm" variant="outline" onClick={() => openDetails(s.id)}>
                        <Eye className="size-3.5" /> تفاصيل
                      </DashButton>
                      {nextAction && (
                        <DashButton
                          size="sm"
                          variant={nextAction.variant}
                          disabled={busy}
                          onClick={() => setConfirming({ shipment: s, nextStatus: nextAction.status, label: nextAction.label })}
                        >
                          <Truck className="size-3.5" /> {nextAction.label}
                        </DashButton>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </DashTable>
        )}
      </DashPanel>

      {/* Create Shipment Dialog */}
      {createOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setCreateOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="create-shp-title" className="w-full max-w-lg border bg-card p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <h2 id="create-shp-title" className="text-base font-bold text-navy">إنشاء شحنة جديدة</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">اختر طلب شراء جاهزًا للشحن وأدخل بيانات الناقل.</p>
              </div>
              <button type="button" onClick={() => setCreateOpen(false)} aria-label="إغلاق" className="grid size-8 place-items-center rounded border hover:bg-muted">
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={submitCreate} className="mt-4 space-y-3">
              <DashField label="طلب الشراء المرجعي">
                <DashSelect value={form.orderId} onChange={(e) => setForm((f) => ({ ...f, orderId: e.target.value }))}>
                  {orderOptions.map((o) => (
                    <option key={o.id} value={o.orderNumber}>
                      {o.orderNumber} — {o.pharmacy?.name} ({formatCount(o.items.length)} أصناف)
                    </option>
                  ))}
                </DashSelect>
              </DashField>
              <div className="grid gap-3 sm:grid-cols-2">
                <DashField label="شركة الشحن / الناقل">
                  <DashInput required value={form.carrier} onChange={(e) => setForm((f) => ({ ...f, carrier: e.target.value }))} />
                </DashField>
                <DashField label="رقم التتبع (اختياري)">
                  <DashInput dir="ltr" value={form.trackingNumber} onChange={(e) => setForm((f) => ({ ...f, trackingNumber: e.target.value }))} placeholder="TRK-9010" />
                </DashField>
              </div>
              <DashField label="تاريخ التسليم المتوقع">
                <DashInput type="date" required value={form.estimatedDelivery} onChange={(e) => setForm((f) => ({ ...f, estimatedDelivery: e.target.value }))} />
              </DashField>
              <div className="flex justify-end gap-2 border-t pt-3">
                <DashButton type="button" variant="outline" onClick={() => setCreateOpen(false)}>إلغاء</DashButton>
                <DashButton type="submit" disabled={busy}>{busy ? "جارٍ الإنشاء…" : "إنشاء الشحنة"}</DashButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shipment Details Dialog */}
      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setSelected(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="detail-shp-title" className="w-full max-w-2xl border bg-card p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <h2 id="detail-shp-title" className="text-base font-bold text-navy">تفاصيل الشحنة {selected.shipmentNumber}</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">{selected.pharmacyName} — طلب {selected.orderId}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="إغلاق" className="grid size-8 place-items-center rounded border hover:bg-muted">
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <div className="grid gap-3 border bg-background p-3 text-xs sm:grid-cols-3">
                <div>
                  <span className="block text-[11px] text-muted-foreground">الحالة</span>
                  <div className="mt-1">
                    <DashBadge tone={(SHIPMENT_STATUS[selected.status] ?? SHIPMENT_STATUS.pending).tone}>
                      {(SHIPMENT_STATUS[selected.status] ?? SHIPMENT_STATUS.pending).label}
                    </DashBadge>
                  </div>
                </div>
                <div>
                  <span className="block text-[11px] text-muted-foreground">الناقل / التتبع</span>
                  <span className="mt-1 block font-semibold text-navy">{selected.carrier} ({selected.trackingNumber})</span>
                </div>
                <div>
                  <span className="block text-[11px] text-muted-foreground">تاريخ التسليم</span>
                  <span className="mt-1 block font-semibold text-navy">
                    {selected.deliveredAt ? formatDate(selected.deliveredAt) : selected.estimatedDelivery}
                  </span>
                </div>
              </div>

              <DashTable headers={["الدواء", "الكمية", "السعر", "الإجمالي"]} minWidth={420}>
                {selected.items.map((item) => (
                  <tr key={item.medicineId}>
                    <td className="px-3 py-2 font-semibold text-navy">{item.nameAr}</td>
                    <td className="tabular px-3 py-2 font-bold">{formatCount(item.quantity)}</td>
                    <td className="px-3 py-2"><DashMoney value={item.unitPrice} /></td>
                    <td className="px-3 py-2"><DashMoney value={item.lineTotal} strong /></td>
                  </tr>
                ))}
              </DashTable>

              <div className="flex items-center justify-between border-t pt-3 text-sm font-bold text-navy">
                <span>إجمالي الشحنة</span>
                <DashMoney value={selected.total} strong />
              </div>

              <div className="flex justify-end gap-2">
                <DashButton variant="outline" onClick={() => setSelected(null)}>إغلاق</DashButton>
                {NEXT_STATUS_ACTION[selected.status] && (
                  <DashButton
                    variant={NEXT_STATUS_ACTION[selected.status].variant}
                    disabled={busy}
                    onClick={() =>
                      setConfirming({
                        shipment: selected,
                        nextStatus: NEXT_STATUS_ACTION[selected.status].status,
                        label: NEXT_STATUS_ACTION[selected.status].label,
                      })
                    }
                  >
                    <CheckCircle2 className="size-4" /> {NEXT_STATUS_ACTION[selected.status].label}
                  </DashButton>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirming && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setConfirming(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="confirm-shp-title" className="w-full max-w-md border bg-card p-5 shadow-xl">
            <h2 id="confirm-shp-title" className="text-base font-bold text-navy">تأكيد {confirming.label}</h2>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">
              {confirming.nextStatus === "delivered"
                ? `سيتم تحويل الشحنة ${confirming.shipment.shipmentNumber} إلى «تم التسليم» وخصم الكميات المحجوزة من مخزون المخزن وإضافتها إلى مخزون الصيدلية.`
                : `هل تريد نقل الشحنة ${confirming.shipment.shipmentNumber} إلى الحالة التالية؟`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <DashButton variant="outline" onClick={() => setConfirming(null)} disabled={busy}>تراجع</DashButton>
              <DashButton
                variant="teal"
                disabled={busy}
                onClick={() => applyStatusUpdate(confirming.shipment, confirming.nextStatus)}
              >
                {busy ? "جارٍ التنفيذ…" : "تأكيد"}
              </DashButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
