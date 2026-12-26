"use client";

import { useMemo, useState } from "react";
import { Edit3, Plus, Power, Search, Tag, Trash2 } from "lucide-react";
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

export function OffersScreen() {
  const { service: ctxService } = usePharmacist();
  const service = useMemo(
    () => (ctxService instanceof MockPharmacistService ? ctxService : getMockPharmacistService()),
    [ctxService],
  );

  const [filters, setFilters] = useState({ q: "", status: "" });
  const offers = useAsyncData(() => service.getOffers(filters), JSON.stringify(filters));
  const inventory = useAsyncData(() => service.getInventory(), "offers-inventory");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    medicineId: "",
    discountPercent: "10",
    minQuantity: "1",
    expiresAt: "2027-03-01",
    isActive: true,
  });

  const rows = offers.data ?? [];
  const invItems = inventory.data ?? [];

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: "",
      medicineId: invItems[0]?.medicineId || "m1",
      discountPercent: "10",
      minQuantity: "1",
      expiresAt: "2027-03-01",
      isActive: true,
    });
    setFormOpen(true);
  };

  const openEdit = (offer) => {
    setEditing(offer);
    setForm({
      title: offer.title,
      medicineId: offer.medicineId,
      discountPercent: String(offer.discountPercent),
      minQuantity: String(offer.minQuantity ?? 1),
      expiresAt: offer.expiresAt,
      isActive: Boolean(offer.isActive),
    });
    setFormOpen(true);
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        medicineId: form.medicineId,
        discountPercent: Number(form.discountPercent),
        minQuantity: Number(form.minQuantity),
        expiresAt: form.expiresAt,
        isActive: form.isActive,
      };
      if (editing) {
        await service.updateOffer(editing.id, payload);
        toast.success("تم تحديث العرض.");
      } else {
        await service.createOffer(payload);
        toast.success("تم إنشاء العرض بنجاح.");
      }
      setFormOpen(false);
      offers.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر حفظ العرض.");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (offer) => {
    try {
      await service.toggleOffer(offer.id);
      toast.success(offer.isActive ? "تم إيقاف العرض." : "تم تفعيل العرض.");
      offers.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر تغيير حالة العرض.");
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setSaving(true);
    try {
      await service.deleteOffer(deleting.id);
      toast.success("تم حذف العرض.");
      setDeleting(null);
      offers.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر حذف العرض.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div dir="rtl">
      <PhPageHead
        title="عروض الصيدلية"
        subtitle="إنشاء وإدارة خصومات الأدوية للمرضى، ومتابعة مرات الاستخدام وتواريخ الانتهاء."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "العروض" }]}
        action={
          <PhButton size="sm" onClick={openCreate}>
            <Plus className="size-4" /> إنشاء عرض
          </PhButton>
        }
      />

      <PhPanel title="تصفية العروض">
        <div className="grid gap-3 p-4 md:grid-cols-2">
          <PhField label="اسم العرض أو الدواء">
            <PhInput
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="مثال: مسكنات أو بنادول"
            />
          </PhField>
          <PhField label="الحالة">
            <PhSelect value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              <option value="">كل العروض</option>
              <option value="active">نشط</option>
              <option value="inactive">متوقف</option>
            </PhSelect>
          </PhField>
        </div>
      </PhPanel>

      <div className="mt-5">
        <PhPanel title={`العروض (${formatCount(rows.length)})`}>
          {offers.loading ? (
            <PhRowsSkeleton rows={5} />
          ) : offers.error ? (
            <PhEmpty title="تعذّر تحميل العروض" body={offers.error} action={<PhButton onClick={offers.reload}>إعادة المحاولة</PhButton>} />
          ) : rows.length === 0 ? (
            <PhEmpty
              title="لا توجد عروض مطابقة"
              body="أنشئ عرض خصم جديدًا لأي دواء متاح في مخزون الصيدلية."
              action={
                <PhButton variant="outline" onClick={() => setFilters({ q: "", status: "" })}>
                  <Search className="size-3.5" /> مسح التصفية
                </PhButton>
              }
            />
          ) : (
            <PhTable headers={["اسم العرض", "الدواء", "الخصم", "السعر بعد الخصم", "تاريخ الانتهاء", "الاستخدامات", "الحالة", "إجراءات"]}>
              {rows.map((offer) => {
                const discounted = offer.basePrice
                  ? Math.round(offer.basePrice * (1 - offer.discountPercent / 100))
                  : 0;
                return (
                  <tr key={offer.id} className="hover:bg-muted/40">
                    <td className="px-3 py-3 font-bold text-navy">{offer.title}</td>
                    <td className="px-3 py-3 text-xs">
                      {offer.medicine?.nameAr || offer.medicineId}
                      <span className="block text-[11px] text-muted-foreground">حد أدنى: {formatCount(offer.minQuantity)}</span>
                    </td>
                    <td className="tabular px-3 py-3 font-bold text-teal">{formatCount(offer.discountPercent)}٪</td>
                    <td className="px-3 py-3">{discounted > 0 ? <PhMoney value={discounted} /> : "—"}</td>
                    <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(offer.expiresAt)}</td>
                    <td className="tabular px-3 py-3">{formatCount(offer.usageCount)}</td>
                    <td className="px-3 py-3">
                      {offer.isActive ? <PhBadge tone="teal">نشط</PhBadge> : <PhBadge tone="muted">متوقف</PhBadge>}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <PhButton size="sm" variant="outline" onClick={() => toggle(offer)}>
                          <Power className="size-3.5" /> {offer.isActive ? "إيقاف" : "تفعيل"}
                        </PhButton>
                        <PhButton size="sm" variant="outline" onClick={() => openEdit(offer)}>
                          <Edit3 className="size-3.5" /> تعديل
                        </PhButton>
                        <PhButton size="sm" variant="danger" onClick={() => setDeleting(offer)}>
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

      <PhDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `تعديل ${editing.title}` : "إنشاء عرض جديد"}
        description="اختر الدواء من المخزون وحدد نسبة الخصم وتاريخ الانتهاء."
        footer={
          <>
            <PhButton variant="outline" onClick={() => setFormOpen(false)}>إلغاء</PhButton>
            <PhButton type="submit" form="offer-form" disabled={saving}>
              <Tag className="size-3.5" /> {saving ? "جاري الحفظ…" : editing ? "حفظ التعديلات" : "إنشاء العرض"}
            </PhButton>
          </>
        }
      >
        <form id="offer-form" onSubmit={submitForm} className="space-y-3">
          <PhField label="اسم العرض">
            <PhInput
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="مثال: خصم الفيتامينات الأسبوعي"
            />
          </PhField>
          <PhField label="الدواء (من مخزون الصيدلية)">
            <PhSelect
              value={form.medicineId}
              onChange={(e) => setForm((f) => ({ ...f, medicineId: e.target.value }))}
            >
              {invItems.map((item) => (
                <option key={item.id} value={item.medicineId}>
                  {item.nameAr} — السعر {item.price} ج.م (الرصيد: {item.quantity})
                </option>
              ))}
            </PhSelect>
          </PhField>
          <div className="grid gap-3 sm:grid-cols-3">
            <PhField label="نسبة الخصم (%)">
              <PhInput
                type="number"
                min="1"
                max="90"
                required
                value={form.discountPercent}
                onChange={(e) => setForm((f) => ({ ...f, discountPercent: e.target.value }))}
              />
            </PhField>
            <PhField label="الحد الأدنى للكمية">
              <PhInput
                type="number"
                min="1"
                required
                value={form.minQuantity}
                onChange={(e) => setForm((f) => ({ ...f, minQuantity: e.target.value }))}
              />
            </PhField>
            <PhField label="تاريخ الانتهاء">
              <PhInput
                type="date"
                required
                value={form.expiresAt}
                onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
              />
            </PhField>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-navy">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
            />
            تفعيل العرض فور الإنشاء
          </label>
        </form>
      </PhDialog>

      <PhDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="تأكيد حذف العرض"
        description={deleting ? `هل تريد حذف عرض «${deleting.title}»؟` : ""}
        footer={
          <>
            <PhButton variant="outline" onClick={() => setDeleting(null)}>تراجع</PhButton>
            <PhButton variant="danger" onClick={confirmDelete} disabled={saving}>
              {saving ? "جاري الحذف…" : "تأكيد الحذف"}
            </PhButton>
          </>
        }
      >
        <p className="text-xs text-muted-foreground">سيتم حذف العرض نهائيًا من قائمة عروض الصيدلية.</p>
      </PhDialog>
    </div>
  );
}
