"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Eye, PackageCheck, Search, X, XCircle } from "lucide-react";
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
  DashTextarea,
} from "@/components/dashboard/ui";

const RETURN_STATUS = {
  pending: { label: "قيد المراجعة", tone: "warning" },
  approved: { label: "موافق عليه", tone: "blue" },
  rejected: { label: "مرفوض", tone: "error" },
  received: { label: "تم الاستلام بالمخزن", tone: "teal" },
};

export function WarehouseReturnsScreen() {
  const { service: ctxService } = useWarehouse();
  const service = useMemo(
    () => (ctxService instanceof MockWarehouseService ? ctxService : getMockWarehouseService()),
    [ctxService],
  );

  const [filters, setFilters] = useState({ q: "", status: "" });
  const returns = useAsyncData(() => service.getReturns(filters), `wh-returns-${JSON.stringify(filters)}`);

  const [selected, setSelected] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = returns.data ?? [];

  const openDetails = async (id) => {
    try {
      const detail = await service.getReturnById(id);
      setSelected(detail);
    } catch (error) {
      toast.error(error?.message || "تعذر تحميل تفاصيل المرتجع.");
    }
  };

  const handleApprove = async (ret) => {
    setBusy(true);
    try {
      const updated = await service.approveReturn(ret.id);
      toast.success(`تمت الموافقة على المرتجع ${updated.returnNumber}.`);
      if (selected?.id === updated.id) setSelected(updated);
      returns.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر اعتماد المرتجع.");
    } finally {
      setBusy(false);
    }
  };

  const openReject = (ret) => {
    setRejectTarget(ret);
    setRejectReason("");
  };

  const submitReject = async (event) => {
    event.preventDefault();
    if (!rejectTarget) return;
    setBusy(true);
    try {
      const updated = await service.rejectReturn(rejectTarget.id, rejectReason);
      toast.success(`تم رفض المرتجع ${updated.returnNumber}.`);
      setRejectTarget(null);
      if (selected?.id === updated.id) setSelected(updated);
      returns.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر رفض المرتجع.");
    } finally {
      setBusy(false);
    }
  };

  const handleReceive = async (ret) => {
    setBusy(true);
    try {
      const updated = await service.receiveReturn(ret.id);
      toast.success(`تم استلام المرتجع ${updated.returnNumber} وإضافة الكميات لمخزون المخزن.`);
      if (selected?.id === updated.id) setSelected(updated);
      returns.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر استلام المرتجع.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="rtl">
      <DashPageHead
        title="إدارة المرتجعات"
        subtitle="مراجعة طلبات المرتجع الواردة من الصيدليات والموافقة أو الرفض وإعادة الكميات للمخزون عند الاستلام."
        breadcrumbs={[{ label: "لوحة المخزن", href: "/warehouse/dashboard" }, { label: "المرتجعات" }]}
      />

      <DashPanel title="بحث وفلترة المرتجعات" className="mb-4">
        <div className="grid gap-3 p-4 md:grid-cols-2">
          <DashField label="رقم المرتجع أو الشحنة أو الصيدلية أو السبب">
            <DashInput
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="مثال: WH-RET-2001 أو تلف"
            />
          </DashField>
          <DashField label="الحالة">
            <DashSelect value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              <option value="">كل الحالات</option>
              <option value="pending">قيد المراجعة</option>
              <option value="approved">موافق عليه</option>
              <option value="rejected">مرفوض</option>
              <option value="received">تم الاستلام بالمخزن</option>
            </DashSelect>
          </DashField>
        </div>
      </DashPanel>

      <DashPanel title={`طلبات المرتجع (${formatCount(rows.length)})`}>
        {returns.loading ? (
          <DashRowsSkeleton rows={4} />
        ) : returns.error ? (
          <DashEmpty title="تعذّر تحميل المرتجعات" body={returns.error} action={<DashButton onClick={returns.reload}>إعادة المحاولة</DashButton>} />
        ) : rows.length === 0 ? (
          <DashEmpty
            title="لا توجد طلبات مرتجع مطابقة"
            body="جرّب مسح عوامل البحث لعرض كل المرتجعات."
            action={
              <DashButton variant="outline" onClick={() => setFilters({ q: "", status: "" })}>
                <Search className="size-3.5" /> مسح الفلاتر
              </DashButton>
            }
          />
        ) : (
          <DashTable headers={["رقم المرتجع", "الشحنة الأصلية", "الصيدلية", "السبب", "الحالة", "التاريخ", "إجراءات"]}>
            {rows.map((r) => {
              const st = RETURN_STATUS[r.status] ?? RETURN_STATUS.pending;
              return (
                <tr key={r.id} className="hover:bg-muted/40">
                  <td className="tabular px-3 py-3 font-bold text-navy">{r.returnNumber}</td>
                  <td className="tabular px-3 py-3 text-xs text-brand-blue">{r.shipmentNumber}</td>
                  <td className="px-3 py-3 text-xs">{r.pharmacyName}</td>
                  <td className="max-w-xs px-3 py-3 text-xs text-muted-foreground">{r.reason}</td>
                  <td className="px-3 py-3"><DashBadge tone={st.tone}>{st.label}</DashBadge></td>
                  <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(r.createdAt)}</td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <DashButton size="sm" variant="outline" onClick={() => openDetails(r.id)}>
                        <Eye className="size-3.5" /> تفاصيل
                      </DashButton>
                      {r.status === "pending" && (
                        <>
                          <DashButton size="sm" variant="teal" disabled={busy} onClick={() => handleApprove(r)}>
                            <CheckCircle2 className="size-3.5" /> موافقة
                          </DashButton>
                          <DashButton size="sm" variant="danger" disabled={busy} onClick={() => openReject(r)}>
                            <XCircle className="size-3.5" /> رفض
                          </DashButton>
                        </>
                      )}
                      {r.status === "approved" && (
                        <DashButton size="sm" variant="primary" disabled={busy} onClick={() => handleReceive(r)}>
                          <PackageCheck className="size-3.5" /> استلام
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

      {/* Details Dialog */}
      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setSelected(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="ret-detail-title" className="w-full max-w-2xl border bg-card p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <h2 id="ret-detail-title" className="text-base font-bold text-navy">تفاصيل المرتجع {selected.returnNumber}</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">{selected.pharmacyName} — شحنة {selected.shipmentNumber}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="إغلاق" className="grid size-8 place-items-center rounded border hover:bg-muted">
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-4 space-y-4">
              <div className="rounded border bg-background p-3 text-xs space-y-1">
                <p><strong className="text-navy">سبب الإرجاع:</strong> {selected.reason}</p>
                {selected.rejectionReason && (
                  <p className="text-destructive"><strong>سبب الرفض:</strong> {selected.rejectionReason}</p>
                )}
              </div>

              <DashTable headers={["الدواء", "الكمية المرتجعة", "سعر الوحدة", "القيمة"]} minWidth={420}>
                {selected.items.map((item) => (
                  <tr key={item.medicineId}>
                    <td className="px-3 py-2 font-semibold text-navy">{item.nameAr}</td>
                    <td className="tabular px-3 py-2 font-bold">{formatCount(item.quantity)}</td>
                    <td className="px-3 py-2"><DashMoney value={item.unitPrice} /></td>
                    <td className="px-3 py-2"><DashMoney value={item.quantity * item.unitPrice} strong /></td>
                  </tr>
                ))}
              </DashTable>

              <div className="flex justify-end gap-2 border-t pt-3">
                <DashButton variant="outline" onClick={() => setSelected(null)}>إغلاق</DashButton>
                {selected.status === "pending" && (
                  <>
                    <DashButton variant="teal" disabled={busy} onClick={() => handleApprove(selected)}>موافقة</DashButton>
                    <DashButton variant="danger" disabled={busy} onClick={() => openReject(selected)}>رفض</DashButton>
                  </>
                )}
                {selected.status === "approved" && (
                  <DashButton variant="primary" disabled={busy} onClick={() => handleReceive(selected)}>استلام وإضافة للمخزون</DashButton>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Dialog */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setRejectTarget(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="ret-reject-title" className="w-full max-w-md border bg-card p-5 shadow-xl">
            <h2 id="ret-reject-title" className="text-base font-bold text-navy">رفض طلب المرتجع {rejectTarget.returnNumber}</h2>
            <form onSubmit={submitReject} className="mt-3 space-y-3">
              <DashField label="سبب الرفض (إلزامي)">
                <DashTextarea
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="أدخل سبب رفض طلب المرتجع"
                />
              </DashField>
              <div className="flex justify-end gap-2">
                <DashButton type="button" variant="outline" onClick={() => setRejectTarget(null)}>إلغاء</DashButton>
                <DashButton type="submit" variant="danger" disabled={busy}>
                  {busy ? "جارٍ الحفظ…" : "تأكيد الرفض"}
                </DashButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
