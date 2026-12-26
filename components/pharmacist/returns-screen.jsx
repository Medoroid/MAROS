"use client";

import { useMemo, useState } from "react";
import { Plus, RotateCcw, Search, Trash2 } from "lucide-react";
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
  PhPageHead,
  PhPanel,
  PhRowsSkeleton,
  PhSelect,
  PhTable,
  PhTextarea,
} from "./ui";

const RETURN_STATUS = {
  pending: { label: "قيد المراجعة", tone: "warning" },
  approved: { label: "موافق عليه", tone: "blue" },
  rejected: { label: "مرفوض", tone: "error" },
  received: { label: "تم الاستلام بالمخزن", tone: "teal" },
};

export function ReturnsScreen() {
  const { service: ctxService } = usePharmacist();
  const service = useMemo(
    () => (ctxService instanceof MockPharmacistService ? ctxService : getMockPharmacistService()),
    [ctxService],
  );

  const [filters, setFilters] = useState({ q: "", status: "" });
  const returns = useAsyncData(() => service.getReturns(filters), JSON.stringify(filters));
  const shipments = useAsyncData(() => service.getShipments(), "returns-shipments");

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [shipmentId, setShipmentId] = useState("");
  const [quantities, setQuantities] = useState({});
  const [reason, setReason] = useState("");

  const rows = returns.data ?? [];
  const shipmentList = shipments.data ?? [];
  const activeShipment = shipmentList.find((s) => s.id === shipmentId) ?? shipmentList[0] ?? null;

  const openCreate = () => {
    const first = shipmentList[0];
    setShipmentId(first?.id || "");
    const initialQty = {};
    if (first?.items?.[0]) initialQty[first.items[0].medicineId] = "1";
    setQuantities(initialQty);
    setReason("");
    setCreateOpen(true);
  };

  const onSelectShipment = (nextId) => {
    setShipmentId(nextId);
    const found = shipmentList.find((s) => s.id === nextId);
    const nextQty = {};
    if (found?.items?.[0]) nextQty[found.items[0].medicineId] = "1";
    setQuantities(nextQty);
  };

  const submitReturn = async (event) => {
    event.preventDefault();
    if (!activeShipment) return;
    setSaving(true);
    try {
      const items = activeShipment.items
        .map((item) => ({
          medicineId: item.medicineId,
          quantity: Number(quantities[item.medicineId] || 0),
        }))
        .filter((i) => i.quantity > 0);
      await service.createReturn({
        shipmentId: activeShipment.id,
        items,
        reason,
      });
      toast.success("تم إرسال طلب المرتجع للمخزن.");
      setCreateOpen(false);
      returns.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر إنشاء طلب المرتجع.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (ret) => {
    try {
      await service.cancelReturn(ret.id);
      toast.success(`تم إلغاء طلب المرتجع ${ret.returnNumber}.`);
      returns.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر إلغاء طلب المرتجع.");
    }
  };

  return (
    <div dir="rtl">
      <PhPageHead
        title="طلبات المرتجع للمخازن"
        subtitle="تقديم ومتابعة طلبات إرجاع الأصناف التالفة أو قريبة الصلاحية إلى المخازن."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "المرتجعات" }]}
        action={
          <PhButton size="sm" onClick={openCreate} disabled={shipmentList.length === 0}>
            <Plus className="size-4" /> إنشاء طلب مرتجع
          </PhButton>
        }
      />

      <PhPanel title="تصفية المرتجعات">
        <div className="grid gap-3 p-4 md:grid-cols-2">
          <PhField label="رقم المرتجع أو الشحنة أو السبب">
            <PhInput
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="مثال: RET-3001 أو صلاحية"
            />
          </PhField>
          <PhField label="الحالة">
            <PhSelect value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              <option value="">كل الحالات</option>
              <option value="pending">قيد المراجعة</option>
              <option value="approved">موافق عليه</option>
              <option value="rejected">مرفوض</option>
              <option value="received">تم الاستلام بالمخزن</option>
            </PhSelect>
          </PhField>
        </div>
      </PhPanel>

      <div className="mt-5">
        <PhPanel title={`المرتجعات (${formatCount(rows.length)})`}>
          {returns.loading ? (
            <PhRowsSkeleton rows={4} />
          ) : returns.error ? (
            <PhEmpty title="تعذّر تحميل المرتجعات" body={returns.error} action={<PhButton onClick={returns.reload}>إعادة المحاولة</PhButton>} />
          ) : rows.length === 0 ? (
            <PhEmpty
              title="لا توجد طلبات مرتجع"
              body="يمكنك إنشاء طلب مرتجع جديد لأي شحنة واردة."
              action={
                <PhButton variant="outline" onClick={() => setFilters({ q: "", status: "" })}>
                  <Search className="size-3.5" /> مسح التصفية
                </PhButton>
              }
            />
          ) : (
            <PhTable headers={["رقم المرتجع", "الشحنة الأصلية", "المخزن", "السبب", "الأصناف", "الحالة", "التاريخ", ""]}>
              {rows.map((r) => {
                const meta = RETURN_STATUS[r.status] ?? RETURN_STATUS.pending;
                return (
                  <tr key={r.id} className="hover:bg-muted/40">
                    <td className="tabular px-3 py-3 font-bold text-navy">{r.returnNumber}</td>
                    <td className="tabular px-3 py-3 text-xs">{r.shipmentNumber}</td>
                    <td className="px-3 py-3 text-xs">{r.warehouseNameAr}</td>
                    <td className="max-w-xs px-3 py-3 text-xs text-muted-foreground">{r.reason}</td>
                    <td className="px-3 py-3 text-xs">
                      {r.items.map((i) => `${i.nameAr} (${formatCount(i.quantity)})`).join("، ")}
                    </td>
                    <td className="px-3 py-3"><PhBadge tone={meta.tone}>{meta.label}</PhBadge></td>
                    <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(r.createdAt)}</td>
                    <td className="px-3 py-3">
                      {r.status === "pending" && (
                        <PhButton size="sm" variant="danger" onClick={() => handleCancel(r)}>
                          <Trash2 className="size-3.5" /> إلغاء
                        </PhButton>
                      )}
                    </td>
                  </tr>
                );
              })}
            </PhTable>
          )}
        </PhPanel>
      </div>

      <PhDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        size="lg"
        title="إنشاء طلب مرتجع جديد"
        description="اختر الشحنة الأصلية، حدد الكميات المرتجعة لكل صنف، واكتب السبب."
        footer={
          <>
            <PhButton variant="outline" onClick={() => setCreateOpen(false)}>إلغاء</PhButton>
            <PhButton type="submit" form="return-form" disabled={saving}>
              <RotateCcw className="size-3.5" /> {saving ? "جاري الإرسال…" : "إرسال طلب المرتجع"}
            </PhButton>
          </>
        }
      >
        <form id="return-form" onSubmit={submitReturn} className="space-y-4">
          <PhField label="الشحنة الأصلية">
            <PhSelect value={activeShipment?.id || ""} onChange={(e) => onSelectShipment(e.target.value)}>
              {shipmentList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shipmentNumber} — {s.warehouseNameAr} (طلب {s.orderId})
                </option>
              ))}
            </PhSelect>
          </PhField>

          {activeShipment && (
            <div>
              <p className="mb-2 text-xs font-bold text-navy">عناصر الشحنة (أدخل الكمية المطلوب إرجاعها)</p>
              <div className="divide-y border">
                {activeShipment.items.map((item) => (
                  <div key={item.medicineId} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                    <div>
                      <span className="font-semibold text-navy">{item.nameAr}</span>
                      <span className="block text-[11px] text-muted-foreground">الكمية بالشحنة: {formatCount(item.quantity)}</span>
                    </div>
                    <PhInput
                      type="number"
                      min="0"
                      max={item.quantity}
                      className="w-24"
                      aria-label={`كمية المرتجع لـ ${item.nameAr}`}
                      value={quantities[item.medicineId] ?? "0"}
                      onChange={(e) => setQuantities((q) => ({ ...q, [item.medicineId]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <PhField label="سبب المرتجع">
            <PhTextarea
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثال: عبوات تالفة أثناء الشحن أو تاريخ صلاحية قريب"
            />
          </PhField>
        </form>
      </PhDialog>
    </div>
  );
}
