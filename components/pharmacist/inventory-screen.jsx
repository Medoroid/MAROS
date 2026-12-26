"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp, Edit3, Package, Plus, Search, Trash2 } from "lucide-react";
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

const STATUS_META = {
  in_stock: { label: "متوفر", tone: "teal" },
  low_stock: { label: "منخفض", tone: "warning" },
  out_of_stock: { label: "نفد", tone: "error" },
};

const MOVEMENT_META = {
  add: { label: "إضافة", tone: "teal" },
  deduct: { label: "خصم", tone: "error" },
  adjust: { label: "تسوية", tone: "blue" },
};

export function InventoryScreen() {
  const { service: ctxService } = usePharmacist();
  const service = useMemo(
    () => (ctxService instanceof MockPharmacistService ? ctxService : getMockPharmacistService()),
    [ctxService],
  );

  const [filters, setFilters] = useState({ q: "", status: "" });
  const inventory = useAsyncData(() => service.getInventory(filters), JSON.stringify(filters));
  const movements = useAsyncData(() => service.getStockMovements(20), "inventory-movements");
  const catalog = useAsyncData(() => service.getCatalogMedicines(), "inventory-catalog");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    medicineId: "m1",
    quantity: "20",
    price: "50",
    reorderPoint: "10",
    note: "",
  });

  const rows = inventory.data ?? [];
  const movementRows = movements.data ?? [];
  const meds = catalog.data ?? [];

  const openAdd = () => {
    setEditing(null);
    const firstMed = meds[0];
    setForm({
      medicineId: firstMed?.id || "m1",
      quantity: "20",
      price: "55",
      reorderPoint: "10",
      note: "",
    });
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      medicineId: item.medicineId,
      quantity: String(item.quantity),
      price: String(item.price),
      reorderPoint: String(item.reorderPoint),
      note: "",
    });
    setFormOpen(true);
  };

  const reloadAll = () => {
    inventory.reload();
    movements.reload();
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await service.updateInventoryItem(editing.id, {
          quantity: Number(form.quantity),
          price: Number(form.price),
          reorderPoint: Number(form.reorderPoint),
          note: form.note,
        });
        toast.success("تم تحديث بيانات الصنف في المخزون.");
      } else {
        await service.addInventoryItem({
          medicineId: form.medicineId,
          quantity: Number(form.quantity),
          price: Number(form.price),
          reorderPoint: Number(form.reorderPoint),
          note: form.note,
        });
        toast.success("تمت إضافة الصنف إلى المخزون.");
      }
      setFormOpen(false);
      reloadAll();
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ بيانات المخزون.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await service.deleteInventoryItem(deleting.id);
      toast.success("تم حذف الصنف من المخزون.");
      setDeleting(null);
      reloadAll();
    } catch (error) {
      toast.error(error?.message || "تعذر حذف الصنف.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div dir="rtl">
      <PhPageHead
        title="مخزون الصيدلية"
        subtitle="متابعة الكميات المتاحة، حدود إعادة الطلب، وسجل حركات المخزون."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "المخزون" }]}
        action={
          <PhButton size="sm" onClick={openAdd}>
            <Plus className="size-4" /> إضافة عنصر
          </PhButton>
        }
      />

      <PhPanel title="تصفية المخزون">
        <div className="grid gap-3 p-4 md:grid-cols-2">
          <PhField label="بحث باسم الدواء أو المادة الفعالة">
            <PhInput
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="مثال: بنادول أو Paracetamol"
              aria-label="بحث في المخزون"
            />
          </PhField>
          <PhField label="حالة التوفر">
            <PhSelect value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              <option value="">كل الحالات</option>
              <option value="in_stock">متوفر</option>
              <option value="low_stock">منخفض</option>
              <option value="out_of_stock">نفد</option>
            </PhSelect>
          </PhField>
        </div>
      </PhPanel>

      <div className="mt-5">
        <PhPanel title={`الأصناف (${formatCount(rows.length)})`} subtitle="البيانات محلية تجريبية ومرتبطة بحركات المخزون">
          {inventory.loading ? (
            <PhRowsSkeleton rows={5} />
          ) : inventory.error ? (
            <PhEmpty title="تعذّر تحميل المخزون" body={inventory.error} action={<PhButton onClick={reloadAll}>إعادة المحاولة</PhButton>} />
          ) : rows.length === 0 ? (
            <PhEmpty
              title="لا توجد أصناف مطابقة"
              body="جرّب مسح عوامل البحث أو أضف صنفًا جديدًا إلى مخزون الصيدلية."
              action={
                <PhButton variant="outline" onClick={() => setFilters({ q: "", status: "" })}>
                  <Search className="size-3.5" /> مسح التصفية
                </PhButton>
              }
            />
          ) : (
            <PhTable headers={["اسم الدواء", "الكمية", "السعر", "حد إعادة الطلب", "الحالة", "إجراءات"]}>
              {rows.map((item) => {
                const st = STATUS_META[item.status] ?? STATUS_META.out_of_stock;
                return (
                  <tr key={item.id} className="hover:bg-muted/40">
                    <td className="px-3 py-3">
                      <span className="block font-bold text-navy">{item.nameAr}</span>
                      <span className="block text-[11px] text-muted-foreground">
                        {item.name} · {item.strength} · {item.form}
                      </span>
                    </td>
                    <td className="tabular px-3 py-3 font-bold text-navy">{formatCount(item.quantity)}</td>
                    <td className="px-3 py-3"><PhMoney value={item.price} /></td>
                    <td className="tabular px-3 py-3 text-muted-foreground">{formatCount(item.reorderPoint)}</td>
                    <td className="px-3 py-3"><PhBadge tone={st.tone}>{st.label}</PhBadge></td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <PhButton size="sm" variant="outline" onClick={() => openEdit(item)}>
                          <Edit3 className="size-3.5" /> تعديل
                        </PhButton>
                        <PhButton size="sm" variant="danger" onClick={() => setDeleting(item)}>
                          <Trash2 className="size-3.5" /> حذف
                        </PhButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </PhTable>
          )}
        </PhPanel>
      </div>

      <div className="mt-5">
        <PhPanel title={`سجل حركات المخزون (آخر ${formatCount(movementRows.length)})`} subtitle="إضافة، خصم، وتسوية الجرد">
          {movements.loading ? (
            <PhRowsSkeleton rows={4} />
          ) : movementRows.length === 0 ? (
            <PhEmpty title="لا توجد حركات مسجلة" body="ستظهر هنا كل عمليات الإضافة والخصم والتسوية." />
          ) : (
            <PhTable headers={["الدواء", "نوع الحركة", "الكمية", "قبل / بعد", "ملاحظة", "التاريخ"]}>
              {movementRows.map((mov) => {
                const meta = MOVEMENT_META[mov.type] ?? MOVEMENT_META.adjust;
                return (
                  <tr key={mov.id} className="hover:bg-muted/40">
                    <td className="px-3 py-3 font-semibold text-navy">{mov.medicineNameAr}</td>
                    <td className="px-3 py-3"><PhBadge tone={meta.tone}>{meta.label}</PhBadge></td>
                    <td className="tabular px-3 py-3 font-bold">{formatCount(mov.quantity)}</td>
                    <td className="tabular px-3 py-3 text-muted-foreground">
                      {formatCount(mov.previousQty)} ← {formatCount(mov.newQty)}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{mov.note || "—"}</td>
                    <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(mov.createdAt)}</td>
                  </tr>
                );
              })}
            </PhTable>
          )}
        </PhPanel>
      </div>

      <p className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
        <Package className="size-3.5" /> يتحدث رصيد المخزون تلقائيًا عند تأكيد استلام الشحنات الواردة من المخازن.
      </p>

      <PhDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `تعديل ${editing.nameAr}` : "إضافة عنصر للمخزون"}
        description={editing ? "عدّل الكمية الحالية أو السعر أو حد إعادة الطلب." : "اختر دواءً من الكتالوج وحدد الرصيد والسعر الابتدائي."}
        footer={
          <>
            <PhButton variant="outline" onClick={() => setFormOpen(false)}>إلغاء</PhButton>
            <PhButton type="submit" form="inventory-form" disabled={saving}>
              <ArrowDownUp className="size-3.5" /> {saving ? "جاري الحفظ…" : editing ? "حفظ التعديلات" : "إضافة للمخزون"}
            </PhButton>
          </>
        }
      >
        <form id="inventory-form" onSubmit={submitForm} className="space-y-3">
          {!editing && (
            <PhField label="الدواء">
              <PhSelect
                value={form.medicineId}
                onChange={(e) => setForm((f) => ({ ...f, medicineId: e.target.value }))}
              >
                {meds.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nameAr} — {m.strength} ({m.form})
                  </option>
                ))}
              </PhSelect>
            </PhField>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            <PhField label="الكمية">
              <PhInput
                type="number"
                min="0"
                required
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
              />
            </PhField>
            <PhField label="السعر (ج.م)">
              <PhInput
                type="number"
                min="1"
                step="0.5"
                required
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              />
            </PhField>
            <PhField label="حد إعادة الطلب">
              <PhInput
                type="number"
                min="0"
                required
                value={form.reorderPoint}
                onChange={(e) => setForm((f) => ({ ...f, reorderPoint: e.target.value }))}
              />
            </PhField>
          </div>
          <PhField label="ملاحظة الحركة (اختياري)">
            <PhInput
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="مثال: جرد يومي أو توريد جديد"
            />
          </PhField>
        </form>
      </PhDialog>

      <PhDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="تأكيد حذف الصنف"
        description={deleting ? `هل تريد حذف «${deleting.nameAr}» من جدول المخزون؟` : ""}
        footer={
          <>
            <PhButton variant="outline" onClick={() => setDeleting(null)}>تراجع</PhButton>
            <PhButton variant="danger" onClick={confirmDelete} disabled={saving}>
              {saving ? "جاري الحذف…" : "تأكيد الحذف"}
            </PhButton>
          </>
        }
      >
        <p className="text-xs leading-6 text-muted-foreground">
          سيُزال الصنف من جدول المخزون الحالي مع تسجيل حركة خصم للكمية المتبقية في سجل الحركات.
        </p>
      </PhDialog>
    </div>
  );
}
