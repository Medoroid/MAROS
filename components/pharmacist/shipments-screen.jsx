"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Eye, PackageCheck, Search, Truck } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { getMockPharmacistService, MockPharmacistService } from "@/lib/pharmacist/services/mock-pharmacist-service";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount, formatDate } from "@/lib/pharmacist/utils/pricing";
import { PhDialog } from "./ph-dialog";
import {
  PhBadge,
  PhButton,
  PhEmpty,
  PhField,
  PhInput,
  PhMoney,
  PhPageHead,
  PhPanel,
  PhRowsSkeleton,
  PhSelect,
  PhTable,
} from "./ui";

const SHIPMENT_STATUS = {
  pending: { label: "قيد التجهيز", tone: "muted" },
  shipped: { label: "تم الشحن", tone: "blue" },
  in_transit: { label: "في الطريق", tone: "warning" },
  delivered: { label: "تم الاستلام", tone: "teal" },
  cancelled: { label: "ملغاة", tone: "error" },
};

export function ShipmentsScreen() {
  const { service: ctxService, refreshNotifications } = usePharmacist();
  const service = useMemo(
    () => (ctxService instanceof MockPharmacistService ? ctxService : getMockPharmacistService()),
    [ctxService],
  );

  const [filters, setFilters] = useState({ q: "", status: "" });
  const shipments = useAsyncData(() => service.getShipments(filters), JSON.stringify(filters));
  const [selected, setSelected] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const rows = shipments.data ?? [];

  const openDetails = async (id) => {
    try {
      const detail = await service.getShipmentById(id);
      setSelected(detail);
    } catch (error) {
      toast.error(error?.message || "تعذر تحميل تفاصيل الشحنة.");
    }
  };

  const confirmReceipt = async (shipment) => {
    setBusyId(shipment.id);
    try {
      const updated = await service.confirmShipmentReceipt(shipment.id);
      toast.success(`تم تأكيد استلام الشحنة ${updated.shipmentNumber} وإضافة الكميات للمخزون.`);
      setSelected(updated);
      shipments.reload();
      refreshNotifications?.().catch(() => {});
    } catch (error) {
      toast.error(error?.message || "تعذر تأكيد استلام الشحنة.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div dir="rtl">
      <PhPageHead
        title="الشحنات الواردة"
        subtitle="متابعة شحنات المخازن الواردة وتأكيد الاستلام لتحديث مخزون الصيدلية تلقائيًا."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "الشحنات" }]}
      />

      <PhPanel title="تصفية الشحنات">
        <div className="grid gap-3 p-4 md:grid-cols-2">
          <PhField label="رقم الشحنة أو الطلب أو المخزن">
            <PhInput
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="مثال: SHP-9001 أو النور"
            />
          </PhField>
          <PhField label="الحالة">
            <PhSelect value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              <option value="">كل الحالات</option>
              <option value="pending">قيد التجهيز</option>
              <option value="shipped">تم الشحن</option>
              <option value="in_transit">في الطريق</option>
              <option value="delivered">تم الاستلام</option>
              <option value="cancelled">ملغاة</option>
            </PhSelect>
          </PhField>
        </div>
      </PhPanel>

      <div className="mt-5">
        <PhPanel title={`الشحنات (${formatCount(rows.length)})`}>
          {shipments.loading ? (
            <PhRowsSkeleton rows={4} />
          ) : shipments.error ? (
            <PhEmpty title="تعذّر تحميل الشحنات" body={shipments.error} action={<PhButton onClick={shipments.reload}>إعادة المحاولة</PhButton>} />
          ) : rows.length === 0 ? (
            <PhEmpty
              title="لا توجد شحنات مطابقة"
              body="جرّب مسح عوامل البحث لعرض كل الشحنات."
              action={
                <PhButton variant="outline" onClick={() => setFilters({ q: "", status: "" })}>
                  <Search className="size-3.5" /> مسح التصفية
                </PhButton>
              }
            />
          ) : (
            <PhTable headers={["رقم الشحنة", "المخزن", "رقم الطلب", "التاريخ", "الإجمالي", "الحالة", "إجراءات"]}>
              {rows.map((s) => {
                const meta = SHIPMENT_STATUS[s.status] ?? SHIPMENT_STATUS.pending;
                const canReceive = ["pending", "shipped", "in_transit"].includes(s.status);
                return (
                  <tr key={s.id} className="hover:bg-muted/40">
                    <td className="tabular px-3 py-3 font-bold text-navy">{s.shipmentNumber}</td>
                    <td className="px-3 py-3 text-xs">{s.warehouseNameAr}</td>
                    <td className="tabular px-3 py-3 text-xs text-muted-foreground">{s.orderId}</td>
                    <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(s.createdAt)}</td>
                    <td className="px-3 py-3"><PhMoney value={s.total} strong /></td>
                    <td className="px-3 py-3"><PhBadge tone={meta.tone}>{meta.label}</PhBadge></td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <PhButton size="sm" variant="outline" onClick={() => openDetails(s.id)}>
                          <Eye className="size-3.5" /> تفاصيل
                        </PhButton>
                        {canReceive && (
                          <PhButton
                            size="sm"
                            variant="teal"
                            disabled={busyId === s.id}
                            onClick={() => confirmReceipt(s)}
                          >
                            <PackageCheck className="size-3.5" />
                            {busyId === s.id ? "جاري التأكيد…" : "تأكيد الاستلام"}
                          </PhButton>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </PhTable>
          )}
        </PhPanel>
      </div>

      <PhDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        size="lg"
        title={selected ? `تفاصيل الشحنة ${selected.shipmentNumber}` : ""}
        description={selected ? `${selected.warehouseNameAr} — طلب ${selected.orderId}` : ""}
        footer={
          selected && (
            <>
              <PhButton variant="outline" onClick={() => setSelected(null)}>إغلاق</PhButton>
              {["pending", "shipped", "in_transit"].includes(selected.status) && (
                <PhButton variant="teal" disabled={busyId === selected.id} onClick={() => confirmReceipt(selected)}>
                  <CheckCircle2 className="size-3.5" />
                  {busyId === selected.id ? "جاري التأكيد…" : "تأكيد الاستلام وإضافة للمخزون"}
                </PhButton>
              )}
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid gap-3 border bg-background p-3 text-xs sm:grid-cols-3">
              <div>
                <span className="block text-[11px] text-muted-foreground">الحالة</span>
                <div className="mt-1">
                  <PhBadge tone={(SHIPMENT_STATUS[selected.status] ?? SHIPMENT_STATUS.pending).tone}>
                    {(SHIPMENT_STATUS[selected.status] ?? SHIPMENT_STATUS.pending).label}
                  </PhBadge>
                </div>
              </div>
              <div>
                <span className="block text-[11px] text-muted-foreground">شركة الشحن / التتبع</span>
                <span className="mt-1 flex items-center gap-1 font-semibold text-navy">
                  <Truck className="size-3.5 text-teal" /> {selected.carrier} ({selected.trackingNumber})
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-muted-foreground">تاريخ التوصيل المتوقع / الفعلي</span>
                <span className="mt-1 block font-semibold text-navy">
                  {selected.deliveredAt ? formatDate(selected.deliveredAt) : selected.estimatedDelivery}
                </span>
              </div>
            </div>

            <PhTable headers={["الدواء", "الكمية", "سعر الوحدة", "الإجمالي"]}>
              {selected.items.map((item) => (
                <tr key={item.medicineId}>
                  <td className="px-3 py-2 font-semibold text-navy">{item.nameAr}</td>
                  <td className="tabular px-3 py-2 font-bold">{formatCount(item.quantity)}</td>
                  <td className="px-3 py-2"><PhMoney value={item.unitPrice} /></td>
                  <td className="px-3 py-2"><PhMoney value={item.lineTotal} strong /></td>
                </tr>
              ))}
            </PhTable>

            <div className="flex items-center justify-between border-t pt-3 text-sm font-bold text-navy">
              <span>إجمالي قيمة الشحنة</span>
              <PhMoney value={selected.total} strong />
            </div>
          </div>
        )}
      </PhDialog>
    </div>
  );
}
