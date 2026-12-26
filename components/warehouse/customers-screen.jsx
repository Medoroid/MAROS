"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, Eye, MapPin, Phone, Save, Search, ShieldAlert, ShieldCheck, X } from "lucide-react";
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
  DashStatus,
  DashTable,
} from "@/components/dashboard/ui";

const TIER_TONE = {
  A: "teal",
  B: "blue",
  C: "muted",
};

export function WarehouseCustomersScreen() {
  const { service: ctxService } = useWarehouse();
  const service = useMemo(
    () => (ctxService instanceof MockWarehouseService ? ctxService : getMockWarehouseService()),
    [ctxService],
  );

  const [filters, setFilters] = useState({ q: "", status: "", city: "" });
  const customers = useAsyncData(() => service.getCustomers(filters), `wh-customers-${JSON.stringify(filters)}`);
  const allCities = useAsyncData(() => service.getCustomers(), "wh-customers-cities");

  const [selected, setSelected] = useState(null);
  const [creditInput, setCreditInput] = useState("");
  const [tierInput, setTierInput] = useState("A");
  const [busy, setBusy] = useState(false);

  const rows = customers.data ?? [];
  const cities = useMemo(
    () => [...new Set((allCities.data ?? []).map((c) => c.city).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar")),
    [allCities.data],
  );

  const openDetails = async (id) => {
    try {
      const detail = await service.getCustomerById(id);
      setSelected(detail);
      if (detail) {
        setCreditInput(String(detail.creditLimit ?? 0));
        setTierInput(detail.tier || "B");
      }
    } catch (error) {
      toast.error(error?.message || "تعذر تحميل بيانات العميل.");
    }
  };

  const saveCredit = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const updated = await service.updateCustomerCredit(selected.id, Number(creditInput));
      toast.success("تم تحديث حد الائتمان بنجاح.");
      setSelected((prev) => ({ ...prev, creditLimit: updated.creditLimit }));
      customers.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر تحديث حد الائتمان.");
    } finally {
      setBusy(false);
    }
  };

  const saveTier = async (nextTier) => {
    if (!selected) return;
    setTierInput(nextTier);
    setBusy(true);
    try {
      const updated = await service.updateCustomerTier(selected.id, nextTier);
      toast.success(`تم تحديث تصنيف العميل إلى الفئة ${updated.tier}.`);
      setSelected((prev) => ({ ...prev, tier: updated.tier }));
      customers.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر تحديث التصنيف.");
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (customer) => {
    setBusy(true);
    try {
      const updated = await service.toggleCustomerStatus(customer.id);
      toast.success(updated.status === "active" ? "تمت إعادة تفعيل العميل." : "تم تعليق حساب العميل.");
      if (selected?.id === updated.id) setSelected((prev) => ({ ...prev, status: updated.status }));
      customers.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر تغيير حالة العميل.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="rtl">
      <DashPageHead
        title="الصيدليات العملاء (CRM)"
        subtitle="إدارة حسابات الصيدليات العملاء، حدود الائتمان، التصنيف، ومراجعة سجل الطلبات."
        breadcrumbs={[{ label: "لوحة المخزن", href: "/warehouse/dashboard" }, { label: "العملاء" }]}
      />

      <DashPanel title="بحث وفلترة العملاء" className="mb-4">
        <div className="grid gap-3 p-4 md:grid-cols-3">
          <DashField label="اسم الصيدلية أو الهاتف">
            <DashInput
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="مثال: الأمل أو 0100"
            />
          </DashField>
          <DashField label="الحالة">
            <DashSelect value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              <option value="">كل الحالات</option>
              <option value="active">نشط</option>
              <option value="suspended">معلّق</option>
            </DashSelect>
          </DashField>
          <DashField label="المدينة">
            <DashSelect value={filters.city} onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}>
              <option value="">كل المدن</option>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </DashSelect>
          </DashField>
        </div>
      </DashPanel>

      <DashPanel title={`قائمة العملاء (${formatCount(rows.length)})`}>
        {customers.loading ? (
          <DashRowsSkeleton rows={5} />
        ) : customers.error ? (
          <DashEmpty title="تعذّر تحميل العملاء" body={customers.error} action={<DashButton onClick={customers.reload}>إعادة المحاولة</DashButton>} />
        ) : rows.length === 0 ? (
          <DashEmpty
            title="لا توجد صيدليات مطابقة"
            body="جرّب مسح عوامل البحث والفلترة."
            action={
              <DashButton variant="outline" onClick={() => setFilters({ q: "", status: "", city: "" })}>
                <Search className="size-3.5" /> مسح الفلاتر
              </DashButton>
            }
          />
        ) : (
          <DashTable headers={["الصيدلية", "المدينة", "الهاتف", "حد الائتمان", "التصنيف", "إجمالي الطلبات", "الحالة", "إجراءات"]}>
            {rows.map((c) => (
              <tr key={c.id} className="hover:bg-muted/40">
                <td className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => openDetails(c.id)}
                    className="text-start font-bold text-navy hover:text-brand-blue hover:underline"
                  >
                    {c.name}
                  </button>
                  <span className="block text-[11px] text-muted-foreground"><DashMoney value={c.totalPurchases} /> إجمالي المشتريات</span>
                </td>
                <td className="px-3 py-3 text-xs">{c.city}</td>
                <td dir="ltr" className="tabular px-3 py-3 text-start text-[11px]">{c.phone}</td>
                <td className="px-3 py-3"><DashMoney value={c.creditLimit} strong /></td>
                <td className="px-3 py-3"><DashBadge tone={TIER_TONE[c.tier] ?? "muted"}>فئة {c.tier}</DashBadge></td>
                <td className="tabular px-3 py-3">{formatCount(c.ordersCount)}</td>
                <td className="px-3 py-3"><DashStatus status={c.status} /></td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <DashButton size="sm" variant="outline" onClick={() => openDetails(c.id)}>
                      <Eye className="size-3.5" /> التفاصيل
                    </DashButton>
                    <DashButton
                      size="sm"
                      variant={c.status === "active" ? "danger" : "teal"}
                      disabled={busy}
                      onClick={() => toggleStatus(c)}
                    >
                      {c.status === "active" ? (
                        <><ShieldAlert className="size-3.5" /> تعليق</>
                      ) : (
                        <><ShieldCheck className="size-3.5" /> إعادة تفعيل</>
                      )}
                    </DashButton>
                  </div>
                </td>
              </tr>
            ))}
          </DashTable>
        )}
      </DashPanel>

      {/* Customer Details Dialog */}
      {selected && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setSelected(null)}>
          <div role="dialog" aria-modal="true" aria-labelledby="cust-detail-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto border bg-card p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b pb-3">
              <div>
                <h2 id="cust-detail-title" className="text-base font-bold text-navy">{selected.name}</h2>
                <p className="mt-1 text-[11px] text-muted-foreground">{selected.city} — {selected.address}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="إغلاق" className="grid size-8 place-items-center rounded border hover:bg-muted">
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="grid gap-3 border bg-background p-3 text-xs sm:grid-cols-3">
                <div className="flex items-center gap-2"><Phone className="size-4 text-teal" /> <span dir="ltr">{selected.phone}</span></div>
                <div className="flex items-center gap-2"><MapPin className="size-4 text-teal" /> <span>{selected.city}</span></div>
                <div className="flex items-center gap-2"><Building2 className="size-4 text-teal" /> <span>إجمالي المشتريات: <DashMoney value={selected.totalPurchases} strong /></span></div>
              </div>

              <div className="grid gap-3 border p-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <DashField label="حد الائتمان الحالي (ج.م)">
                    <div className="flex gap-2">
                      <DashInput
                        type="number"
                        min="0"
                        step="500"
                        value={creditInput}
                        onChange={(e) => setCreditInput(e.target.value)}
                      />
                      <DashButton size="md" onClick={saveCredit} disabled={busy}>
                        <Save className="size-3.5" /> حفظ
                      </DashButton>
                    </div>
                  </DashField>
                </div>
                <div className="space-y-2">
                  <DashField label="تصنيف العميل">
                    <DashSelect value={tierInput} onChange={(e) => saveTier(e.target.value)} disabled={busy}>
                      <option value="A">فئة A (ممتاز)</option>
                      <option value="B">فئة B (جيد)</option>
                      <option value="C">فئة C (عادي)</option>
                    </DashSelect>
                  </DashField>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-bold text-navy">آخر ١٠ طلبات ({formatCount(selected.recentOrders?.length ?? 0)})</h3>
                {!selected.recentOrders?.length ? (
                  <p className="text-xs text-muted-foreground">لا توجد طلبات مسجلة لهذا العميل.</p>
                ) : (
                  <DashTable headers={["رقم الطلب", "التاريخ", "الأصناف", "الإجمالي", "الحالة"]} minWidth={420}>
                    {selected.recentOrders.slice(0, 10).map((o) => (
                      <tr key={o.id}>
                        <td className="px-3 py-2 font-bold text-navy">
                          {selected.pharmacyId === "pharmacy-demo-1" ? (
                            <Link href={`/warehouse/orders/${o.id}`} className="text-brand-blue hover:underline">{o.orderNumber}</Link>
                          ) : (
                            o.orderNumber
                          )}
                        </td>
                        <td className="px-3 py-2 text-[11px] text-muted-foreground">{formatDate(o.createdAt)}</td>
                        <td className="tabular px-3 py-2">{formatCount(o.itemsCount)}</td>
                        <td className="px-3 py-2"><DashMoney value={o.total} strong /></td>
                        <td className="px-3 py-2"><DashStatus status={o.status} /></td>
                      </tr>
                    ))}
                  </DashTable>
                )}
              </div>

              <div className="flex justify-between border-t pt-3">
                <DashButton
                  variant={selected.status === "active" ? "danger" : "teal"}
                  disabled={busy}
                  onClick={() => toggleStatus(selected)}
                >
                  {selected.status === "active" ? "تعليق العميل" : "إعادة تفعيل العميل"}
                </DashButton>
                <DashButton variant="outline" onClick={() => setSelected(null)}>إغلاق</DashButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
