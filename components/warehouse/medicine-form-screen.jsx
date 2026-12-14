"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, LoaderCircle, Save } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useWarehouse } from "./warehouse-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashButton,
  DashCheckbox,
  DashEmpty,
  DashField,
  DashInput,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
  DashTextarea,
} from "@/components/dashboard/ui";

const BLANK = {
  nameAr: "",
  name: "",
  activeIngredient: "",
  strength: "",
  form: "",
  packSize: "",
  category: "",
  manufacturer: "",
  barcode: "",
  description: "",
  imageUrl: "",
  requiresPrescription: false,
  isPublished: true,
  sellPrice: "",
  quantity: 0,
  minThreshold: 5,
};

function toForm(medicine) {
  return {
    nameAr: medicine.nameAr ?? "",
    name: medicine.name ?? "",
    activeIngredient: medicine.activeIngredient ?? "",
    strength: medicine.strength ?? "",
    form: medicine.form ?? "",
    packSize: medicine.packSize ?? "",
    category: medicine.category ?? "",
    manufacturer: medicine.manufacturer ?? "",
    barcode: medicine.barcode ?? "",
    description: medicine.description ?? "",
    imageUrl: medicine.imageUrl ?? "",
    requiresPrescription: Boolean(medicine.requiresPrescription),
    isPublished: medicine.isPublished !== false,
    sellPrice: medicine.inventory?.basePrice ?? "",
    quantity: medicine.inventory?.quantity ?? 0,
    minThreshold: medicine.inventory?.minThreshold ?? 5,
  };
}

export function MedicineFormScreen() {
  const { id } = useParams();
  const router = useRouter();
  const { service } = useWarehouse();
  const { tr } = useDashboardLocale();
  const isEdit = Boolean(id);
  const options = useAsyncData(() => service.getFilterOptions(), "medicine-form-options");
  const detail = useAsyncData(() => (isEdit ? service.getMedicine(id) : Promise.resolve(null)), `medicine-form-${id ?? "new"}`);
  const [form, setForm] = useState(BLANK);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    if (!isEdit || !detail.data?.medicine) return undefined;
    const timer = window.setTimeout(() => setForm(toForm(detail.data.medicine)), 0);
    return () => window.clearTimeout(timer);
  }, [isEdit, detail.data]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  function validateClient() {
    const next = {};
    if (!form.nameAr.trim()) next.nameAr = tr("الاسم العربي مطلوب.", "Arabic name is required.");
    if (!form.name.trim()) next.name = tr("الاسم الإنجليزي مطلوب.", "English name is required.");
    if (!form.category) next.category = tr("اختر تصنيفًا.", "Choose a category.");
    if (!form.form) next.form = tr("اختر الشكل الدوائي.", "Choose a dosage form.");
    const price = Number(form.sellPrice);
    if (!Number.isFinite(price) || price <= 0) next.sellPrice = tr("السعر يجب أن يكون أكبر من صفر.", "Price must be greater than zero.");
    if (!isEdit) {
      const qty = Number(form.quantity);
      if (!Number.isInteger(qty) || qty < 0) next.quantity = tr("الكمية يجب أن تكون عددًا صحيحًا غير سالب.", "Quantity must be a non-negative integer.");
      const threshold = Number(form.minThreshold);
      if (!Number.isInteger(threshold) || threshold < 0) next.minThreshold = tr("حد التنبيه غير صحيح.", "Threshold is invalid.");
    }
    return next;
  }

  async function save(event) {
    event.preventDefault();
    const nextErrors = validateClient();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setBusy(true);
    setSaveError(null);
    try {
      const payload = {
        ...form,
        sellPrice: Number(form.sellPrice),
        quantity: Number(form.quantity),
        minThreshold: Number(form.minThreshold),
      };
      const result = isEdit ? await service.updateMedicine(id, payload) : await service.createMedicine(payload);
      const medicineId = result?.medicine?.id ?? result?.id;
      toast.success(isEdit ? tr("حُفظت بيانات الدواء.", "Medicine updated.") : tr("أُضيف الدواء إلى كتالوج المخزن.", "Medicine added to the warehouse catalogue."));
      router.push(medicineId ? `/warehouse/medicines/${medicineId}` : "/warehouse/medicines");
    } catch (err) {
      setSaveError(err?.message ?? tr("تعذّر حفظ الدواء.", "Medicine could not be saved."));
    } finally {
      setBusy(false);
    }
  }

  if (isEdit && detail.loading) {
    return (
      <>
        <DashPageHead title={tr("تعديل دواء", "Edit medicine")} />
        <DashPanel><DashRowsSkeleton rows={7} /></DashPanel>
      </>
    );
  }

  if (isEdit && (detail.error || !detail.data)) {
    return (
      <DashEmpty
        title={tr("الدواء غير موجود", "Medicine not found")}
        body={detail.error ?? tr("ربما حُذف أو أنه المعرّف غير صحيح.", "It may have been removed or the id is invalid.")}
        action={<DashButton as="link" href="/warehouse/medicines">{tr("كل الأدوية", "All medicines")}</DashButton>}
      />
    );
  }

  const title = isEdit ? tr("تعديل دواء", "Edit medicine") : tr("إضافة دواء جديد", "Add a new medicine");
  const optionsData = options.data;

  return (
    <>
      <DashPageHead
        title={title}
        subtitle={tr(
          "بيانات الهوية هنا خاصة بكتالوج هذا المخزن. تعديل السعر ينشئ حركة سعر ولا يغيّر الأسعار المحفوظة في الطلبات السابقة.",
          "Identity data here belongs to this warehouse catalogue. Price edits create a price movement and never change prices snapshotted in earlier orders.",
        )}
        breadcrumbs={[
          { label: tr("لوحة المخزن", "Warehouse overview"), href: "/warehouse/dashboard" },
          { label: tr("الأدوية", "Medicines"), href: "/warehouse/medicines" },
          { label: isEdit ? tr("تعديل", "Edit") : tr("جديد", "New") },
        ]}
        action={<Link href="/warehouse/medicines" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> {tr("رجوع", "Back")}</Link>}
      />

      {saveError && (
        <DashNotice tone="error" className="mb-4">
          {saveError}
        </DashNotice>
      )}

      <form onSubmit={save} className="grid min-w-0 gap-5 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-5">
          <DashPanel title={tr("بيانات الدواء", "Medicine identity")}>
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <DashField label={tr("الاسم العربي *", "Arabic name *")} error={errors.nameAr}>
                <DashInput value={form.nameAr} onChange={(e) => set("nameAr", e.target.value)} required />
              </DashField>
              <DashField label={tr("الاسم الإنجليزي *", "English name *")} error={errors.name}>
                <DashInput dir="ltr" className="text-start" value={form.name} onChange={(e) => set("name", e.target.value)} required />
              </DashField>
              <DashField label={tr("المادة الفعالة", "Active ingredient")}>
                <DashInput dir="auto" value={form.activeIngredient} onChange={(e) => set("activeIngredient", e.target.value)} />
              </DashField>
              <DashField label={tr("التركيز", "Strength")}>
                <DashInput dir="auto" value={form.strength} onChange={(e) => set("strength", e.target.value)} />
              </DashField>
              <DashField label={tr("التصنيف *", "Category *")} error={errors.category}>
                <DashSelect value={form.category} onChange={(e) => set("category", e.target.value)} required>
                  <option value="">{tr("اختر التصنيف", "Choose category")}</option>
                  {(optionsData?.categories ?? []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </DashSelect>
              </DashField>
              <DashField label={tr("الشكل الدوائي *", "Dosage form *")} error={errors.form}>
                <DashSelect value={form.form} onChange={(e) => set("form", e.target.value)} required>
                  <option value="">{tr("اختر الشكل", "Choose form")}</option>
                  {(optionsData?.forms ?? []).map((f) => <option key={f} value={f}>{f}</option>)}
                </DashSelect>
              </DashField>
              <DashField label={tr("حجم العبوة", "Pack size")}>
                <DashInput value={form.packSize} onChange={(e) => set("packSize", e.target.value)} />
              </DashField>
              <DashField label={tr("الشركة المصنعة", "Manufacturer")}>
                <DashInput dir="auto" value={form.manufacturer} onChange={(e) => set("manufacturer", e.target.value)} />
              </DashField>
              <DashField label={tr("الباركود", "Barcode")} error={errors.barcode} hint={tr("اختياري، ويجب ألا يتكرر داخل كتالوج المخزن.", "Optional and unique within this warehouse catalogue.")}>
                <DashInput dir="ltr" className="text-start" value={form.barcode} onChange={(e) => set("barcode", e.target.value)} />
              </DashField>
              <DashField label={tr("رابط صورة (اختياري)", "Image URL (optional)")}>
                <DashInput dir="ltr" className="text-start" value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} placeholder="https://…" />
              </DashField>
              <DashField label={tr("الوصف", "Description")} className="sm:col-span-2">
                <DashTextarea value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={2000} />
              </DashField>
              <div className="flex flex-wrap items-center gap-5 sm:col-span-2">
                <DashCheckbox label={tr("يتطلب روشتة", "Requires prescription")} checked={form.requiresPrescription} onChange={(e) => set("requiresPrescription", e.target.checked)} />
                <DashCheckbox label={tr("منشور في كتالوج المخزن", "Published in catalogue")} checked={form.isPublished} onChange={(e) => set("isPublished", e.target.checked)} />
              </div>
            </div>
          </DashPanel>

          <DashPanel title={tr("المخزون والسعر", "Inventory & price")}>
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <DashField
                label={tr("سعر البيع للصيدليات *", "Selling price to pharmacies *")}
                error={errors.sellPrice}
                hint={isEdit ? tr("تعديل السعر يسجل حركة سعر ولا يمس الطلبات السابقة.", "Changing price records a movement and never touches historical orders.") : tr("يُخزَّن كسعر قائمة، والخصم يُضاف لاحقًا عبر العرض.", "Stored as list price; discounts are added by offers later.")}
              >
                <DashInput type="number" min="0.01" step="0.01" inputMode="decimal" value={form.sellPrice} onChange={(e) => set("sellPrice", e.target.value)} required />
              </DashField>
              <DashField label={tr("حد التنبيه", "Low-stock threshold")} error={errors.minThreshold} hint={isEdit ? tr("يمكن تعديل الحد من صفحة المخزون.", "The threshold can be edited from inventory.") : undefined}>
                <DashInput type="number" min="0" step="1" inputMode="numeric" value={form.minThreshold} onChange={(e) => set("minThreshold", e.target.value)} disabled={isEdit} />
              </DashField>
              {!isEdit && (
                <DashField label={tr("الكمية الابتدائية", "Initial quantity")} error={errors.quantity}>
                  <DashInput type="number" min="0" step="1" inputMode="numeric" value={form.quantity} onChange={(e) => set("quantity", e.target.value)} />
                </DashField>
              )}
            </div>
          </DashPanel>
        </div>

        <aside className="min-w-0 space-y-5">
          <DashPanel title={tr("الحفظ", "Save")}>
            <div className="space-y-3 p-4">
              <p className="text-[11px] leading-5 text-muted-foreground">
                {tr(
                  "لا تُعدَّل بيانات مخزن آخر، ولا يمكن تكرار الباركود داخل هذا المخزن. حقول المخزون والسعر تُتحقق داخل الخدمة أيضًا.",
                  "No other warehouse is affected, and barcodes cannot repeat within this warehouse. Stock and price fields are also validated in the service.",
                )}
              </p>
              <DashButton type="submit" className="w-full" disabled={busy}>
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                {isEdit ? tr("حفظ التعديلات", "Save changes") : tr("إضافة الدواء", "Add medicine")}
              </DashButton>
              <DashButton as="link" href={isEdit ? `/warehouse/medicines/${id}` : "/warehouse/medicines"} variant="outline" className="w-full">
                {tr("إلغاء", "Cancel")}
              </DashButton>
            </div>
          </DashPanel>
          <DashNotice tone="warning">
            {tr(
              "هذه بيانات عرض وهمية. لا تُدخل معلومات دواء حقيقية أو أسرار تجارية.",
              "This is fictional demo data. Do not enter real medicine information or trade secrets.",
            )}
          </DashNotice>
        </aside>
      </form>
    </>
  );
}
