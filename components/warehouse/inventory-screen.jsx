"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Boxes, Filter, Pencil, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { formatCount, formatDate } from "@/lib/pharmacist/utils/pricing";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useWarehouse } from "./warehouse-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashField,
  DashInput,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashPagination,
  DashRowsSkeleton,
  DashSelect,
  DashStatus,
  DashTable,
  DashTextarea,
  SearchInput,
} from "@/components/dashboard/ui";

const MOVEMENT_TYPES = {
  initial: "رصيد افتتاحي",
  add: "إضافة",
  deduct: "خصم",
  adjust: "تسوية",
  reserve: "حجز لطلب",
  sale: "بيع/تسليم",
  price_change: "تعديل سعر",
};

function AdjustDialog({ row, busy, error, form, setForm, onClose, onConfirm }) {
  if (!row) return null;
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="adjust-title" className="w-full max-w-md border bg-card p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="adjust-title" className="text-base font-bold text-navy">تعديل مخزون {row.nameAr}</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              المتاح {formatCount(row.availableQuantity)} · الكلي {formatCount(row.quantity)} · محجوز {formatCount(row.reservedQuantity)}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </div>
        <div className="mt-4 space-y-3">
          <DashField label="نوع الحركة">
            <DashSelect value={form.type} onChange={(e) => set("type", e.target.value)}>
              <option value="add">إضافة كمية</option>
              <option value="deduct">خصم كمية</option>
              <option value="adjust">تسوية إلى كمية محددة</option>
            </DashSelect>
          </DashField>
          <DashField
            label={form.type === "adjust" ? "الكمية الجديدة" : "الكمية"}
            hint={form.type === "adjust" ? "ستصبح هذه الكمية هي الرصيد الكلي بعد التسوية." : undefined}
          >
            <DashInput type="number" min="0" step="1" inputMode="numeric" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} autoFocus />
          </DashField>
          <DashField label="سبب الحركة (إلزامي)">
            <DashTextarea value={form.reason} onChange={(e) => set("reason", e.target.value)} maxLength={300} placeholder="مثال: استلام شحنة مورد / تسوية جرد" />
          </DashField>
          {error && <p role="alert" className="rounded border border-destructive/30 bg-soft-error px-3 py-2 text-xs font-semibold text-destructive">{error}</p>}
          <DashNotice tone="warning">
            لا يمكن أن يصبح الرصيد سالبًا أو أقل من الكمية المحجوزة. كل تعديل يُسجَّل كحركة مستقلة بتاريخ وسبب ومستخدم.
          </DashNotice>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>إلغاء</DashButton>
          <DashButton type="button" onClick={onConfirm} disabled={busy}>{busy ? "جارٍ الحفظ…" : "تنفيذ الحركة"}</DashButton>
        </div>
      </div>
    </div>
  );
}

export function WarehouseInventoryScreen() {
  const { service } = useWarehouse();
  const { tr } = useDashboardLocale();
  const params = useSearchParams();
  const [filters, setFilters] = useState({
    q: "",
    stock: params.get("stock") ?? "",
    medicine: params.get("medicine") ?? "",
    sort: "quantity_asc",
  });
  const [page, setPage] = useState(1);
  const [mPage, setMPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ type: "add", quantity: "", reason: "" });
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  const inventory = useAsyncData(
    () => service.getInventory({ ...filters, page }),
    `warehouse-inventory-${JSON.stringify(filters)}-${page}`,
  );
  const movements = useAsyncData(
    () => service.getMovements({ medicine: filters.medicine, page: mPage }),
    `warehouse-movements-${filters.medicine}-${mPage}`,
  );

  function set(key, value) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }

  function openAdjust(row, type = "add") {
    setSelected(row);
    setForm({ type, quantity: type === "adjust" ? String(row.quantity) : "", reason: "" });
    setActionError(null);
  }

  async function confirmAdjust() {
    setBusy(true);
    setActionError(null);
    try {
      await service.updateInventory(selected.medicineId, {
        type: form.type,
        quantity: Number(form.quantity),
        reason: form.reason,
      });
      toast.success("سُجلت حركة المخزون وتم تحديث الرصيد.");
      setSelected(null);
      inventory.reload();
      movements.reload();
    } catch (err) {
      setActionError(err?.message ?? "تعذّر تعديل المخزون.");
    } finally {
      setBusy(false);
    }
  }

  const summary = inventory.data?.summary;
  const selectedMedicineName = filters.medicine
    ? inventory.data?.items?.find((r) => r.medicineId === filters.medicine)?.nameAr ?? filters.medicine
    : null;

  return (
    <>
      <DashPageHead
        title={tr("مخزون المخزن", "Warehouse inventory")}
        subtitle={tr(
          "الكميات المتاحة والكميات المحجوزة لطلبات مقبولة. لكل تعديل حركة مسجلة، ولا يمكن تجاوز الرصيد المحجوز.",
          "Available stock and quantities reserved by accepted orders. Every change creates a movement and cannot drop below reserved stock.",
        )}
        breadcrumbs={[{ label: tr("لوحة المخزن", "Warehouse overview"), href: "/warehouse/dashboard" }, { label: tr("المخزون", "Inventory") }]}
        action={<DashButton type="button" variant="outline" size="sm" onClick={() => { inventory.reload(); movements.reload(); }}><RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>}
      />

      {summary && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div className="border bg-card p-3"><p className="text-[10px] text-muted-foreground">{tr("إجمالي الأصناف", "Total items")}</p><p className="tabular mt-1 text-lg font-bold text-navy">{formatCount(inventory.data.total)}</p></div>
          <div className="border bg-card p-3"><p className="text-[10px] text-muted-foreground">{tr("متوفر", "Available")}</p><p className="tabular mt-1 text-lg font-bold text-teal">{formatCount(summary.available)}</p></div>
          <div className="border bg-card p-3"><p className="text-[10px] text-muted-foreground">{tr("منخفض", "Low")}</p><p className="tabular mt-1 text-lg font-bold text-warning">{formatCount(summary.low)}</p></div>
          <div className="border bg-card p-3"><p className="text-[10px] text-muted-foreground">{tr("غير متوفر", "Out")}</p><p className="tabular mt-1 text-lg font-bold text-destructive">{formatCount(summary.out)}</p></div>
          <div className="border bg-card p-3"><p className="text-[10px] text-muted-foreground">{tr("الإجمالي / المحجوز", "Total / reserved")}</p><p className="tabular mt-1 text-sm font-bold text-navy">{formatCount(summary.totalQuantity)} / {formatCount(summary.reservedQuantity)}</p></div>
        </div>
      )}

      <DashPanel title={tr("بحث وفلترة المخزون", "Search & filter inventory")} className="mb-4">
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashField label={tr("بحث", "Search")} className="sm:col-span-2">
            <SearchInput value={filters.q} onChange={(e) => set("q", e.target.value)} placeholder={tr("اسم الدواء أو الباركود", "Medicine name or barcode")} />
          </DashField>
          <DashField label={tr("الحالة", "Status")}>
            <DashSelect value={filters.stock} onChange={(e) => set("stock", e.target.value)}>
              <option value="">{tr("كل الحالات", "All states")}</option>
              <option value="in_stock">{tr("متوفر", "Available")}</option>
              <option value="low_stock">{tr("منخفض", "Low")}</option>
              <option value="out_of_stock">{tr("غير متوفر", "Out")}</option>
            </DashSelect>
          </DashField>
          <DashField label={tr("الترتيب", "Sort")}>
            <DashSelect value={filters.sort} onChange={(e) => set("sort", e.target.value)}>
              <option value="quantity_asc">{tr("الكمية: الأقل", "Quantity: low")}</option>
              <option value="quantity_desc">{tr("الكمية: الأعلى", "Quantity: high")}</option>
              <option value="threshold_asc">{tr("حد التنبيه", "Threshold")}</option>
              <option value="name_asc">{tr("الاسم", "Name")}</option>
            </DashSelect>
          </DashField>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 xl:col-span-4">
            <DashButton type="button" size="sm" variant="outline" onClick={() => setFilters({ q: "", stock: "", medicine: "", sort: "quantity_asc" })}><Filter className="size-3.5" /> {tr("مسح الفلاتر", "Clear filters")}</DashButton>
            {selectedMedicineName && (
              <button type="button" onClick={() => set("medicine", "")} className="inline-flex items-center gap-1 rounded-full border bg-soft-blue px-2 py-1 text-[10px] font-semibold text-brand-blue">
                {tr("دواء محدد", "Filtered medicine")}: {selectedMedicineName} <X className="size-3" />
              </button>
            )}
            {inventory.data && <span className="ms-auto text-[11px] text-muted-foreground">{tr("النتائج", "Results")}: {formatCount(inventory.data.total)}</span>}
          </div>
        </div>
      </DashPanel>

      {inventory.error && (
        <DashEmpty title={tr("تعذّر تحميل المخزون", "Inventory could not be loaded")} body={inventory.error} action={<DashButton type="button" onClick={inventory.reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>} />
      )}

      {!inventory.error && (
        <DashPanel title={tr("أرصدة المخزون", "Stock balances")}>
          {inventory.loading ? (
            <DashRowsSkeleton rows={7} />
          ) : !inventory.data?.items?.length ? (
            <DashEmpty className="border-0" title={tr("لا توجد أصناف مطابقة", "No matching items")} body={tr("امسح الفلاتر أو أضف دواءً جديدًا.", "Clear filters or add a new medicine.")} />
          ) : (
            <>
              <DashTable headers={[tr("الدواء", "Medicine"), tr("المتاح", "Available"), tr("محجوز", "Reserved"), tr("الكلي", "Total"), tr("حد التنبيه", "Threshold"), tr("الحالة", "Status"), tr("آخر تحديث", "Updated"), ""]} minWidth={860}>
                {inventory.data.items.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/30">
                    <td className="px-3 py-3">
                      <span className="block font-bold text-navy">{row.nameAr}</span>
                      <span className="block text-[10px] text-muted-foreground" dir="ltr">{row.name} · {row.barcode || "—"}</span>
                    </td>
                    <td className="tabular px-3 py-3 font-bold text-navy">{formatCount(row.availableQuantity)}</td>
                    <td className="tabular px-3 py-3 text-warning">{formatCount(row.reservedQuantity)}</td>
                    <td className="tabular px-3 py-3">{formatCount(row.quantity)}</td>
                    <td className="tabular px-3 py-3">{formatCount(row.minThreshold)}</td>
                    <td className="px-3 py-3"><DashStatus status={row.availability} /></td>
                    <td className="px-3 py-3 text-[10px] text-muted-foreground">{formatDate(row.updatedAt)}</td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => openAdjust(row, "add")} className="inline-flex items-center gap-1 text-[11px] font-bold text-teal">+ {tr("إضافة", "Add")}</button>
                        <button type="button" onClick={() => openAdjust(row, "deduct")} className="inline-flex items-center gap-1 text-[11px] font-bold text-destructive">− {tr("خصم", "Deduct")}</button>
                        <button type="button" onClick={() => openAdjust(row, "adjust")} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue"><Pencil className="size-3" /> {tr("تسوية", "Adjust")}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </DashTable>
              <DashPagination page={inventory.data.page} pages={inventory.data.pages} total={inventory.data.total} onPage={setPage} labels={{ previous: tr("السابق", "Previous"), next: tr("التالي", "Next"), of: tr("من", "of") }} />
            </>
          )}
        </DashPanel>
      )}

      <DashPanel className="mt-5" title={tr("سجل حركات المخزون", "Inventory movement log")} subtitle={tr("الحركات التاريخية لا تتغير عند تعديل الرصيد الحالي.", "Historical movements never change when current stock is edited.")}>
        {movements.loading ? (
          <DashRowsSkeleton rows={5} />
        ) : !movements.data?.items?.length ? (
          <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد حركات مخزون مطابقة.", "No matching inventory movements.")}</p>
        ) : (
          <>
            <DashTable headers={[tr("الدواء", "Medicine"), tr("النوع", "Type"), tr("السابق", "Previous"), tr("الجديد", "New"), tr("السبب", "Reason"), tr("المستخدم", "User"), tr("التاريخ", "Date")]} minWidth={780}>
              {movements.data.items.map((movement) => (
                <tr key={movement.id}>
                  <td className="px-3 py-3">{movement.medicine?.nameAr ?? movement.medicineId}</td>
                  <td className="px-3 py-3"><DashBadge tone={movement.type === "add" || movement.type === "initial" ? "teal" : movement.type === "sale" ? "blue" : "warning"}>{MOVEMENT_TYPES[movement.type] ?? movement.type}</DashBadge></td>
                  <td className="tabular px-3 py-3">{formatCount(movement.previousQuantity)}</td>
                  <td className="tabular px-3 py-3 font-bold text-navy">{formatCount(movement.newQuantity)}</td>
                  <td className="max-w-xs px-3 py-3 text-[11px]">{movement.reason}</td>
                  <td className="px-3 py-3 text-[10px] text-muted-foreground">{movement.user}</td>
                  <td className="px-3 py-3 text-[10px] text-muted-foreground">{formatDate(movement.at)}</td>
                </tr>
              ))}
            </DashTable>
            <DashPagination page={movements.data.page} pages={movements.data.pages} total={movements.data.total} onPage={setMPage} labels={{ previous: tr("السابق", "Previous"), next: tr("التالي", "Next"), of: tr("من", "of") }} />
          </>
        )}
      </DashPanel>

      <p className="mt-4 flex items-start gap-2 text-[10px] text-muted-foreground">
        <Boxes className="mt-0.5 size-3.5 shrink-0" />
        {tr(
          "الكمية المحجوزة تمثل طلبات قبلها المخزن ولم تُسلَّم بعد. لا يمكن بيع نفس الكمية مرتين لأن القبول يتحقق من المتاح ويحجزه.",
          "Reserved quantity represents accepted orders not yet delivered. Stock cannot be sold twice because acceptance checks and reserves available stock.",
        )}
      </p>

      <AdjustDialog
        row={selected}
        busy={busy}
        error={actionError}
        form={form}
        setForm={setForm}
        onClose={() => !busy && setSelected(null)}
        onConfirm={confirmAdjust}
      />
    </>
  );
}
