"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, LoaderCircle, Save, Tag } from "lucide-react";
import { toast } from "sonner";
import { formatCount, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useWarehouse } from "./warehouse-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashButton,
  DashCheckbox,
  DashEmpty,
  DashField,
  DashInput,
  DashMoney,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
} from "@/components/dashboard/ui";

function todayPlus(days) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

export function OfferFormScreen() {
  const { id } = useParams();
  const params = useSearchParams();
  const router = useRouter();
  const { service } = useWarehouse();
  const { tr } = useDashboardLocale();
  const isEdit = Boolean(id);
  const catalog = useAsyncData(() => service.getCatalog({ pageSize: 50, sort: "name_asc" }), "offer-form-catalog");
  const detail = useAsyncData(() => (isEdit ? service.getOffer(id) : Promise.resolve(null)), `offer-form-${id ?? "new"}`);
  const [form, setForm] = useState({
    medicineId: params.get("medicine") ?? "",
    discountPercentage: 10,
    minimumOrderQuantity: 5,
    validFrom: todayPlus(0),
    validTo: todayPlus(90),
    isActive: true,
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    if (!isEdit || !detail.data) return undefined;
    const offer = detail.data;
    const timer = window.setTimeout(
      () =>
        setForm({
          medicineId: offer.medicineId,
          discountPercentage: offer.discountPercentage,
          minimumOrderQuantity: offer.minimumOrderQuantity,
          validFrom: offer.validFrom,
          validTo: offer.validTo,
          isActive: offer.isActive,
        }),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [isEdit, detail.data]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const medicines = catalog.data?.items ?? [];
  const selected = medicines.find((m) => m.medicineId === form.medicineId || m.id === form.medicineId);
  const basePrice = selected?.basePrice ?? detail.data?.originalPrice ?? 0;
  const discount = Math.min(90, Math.max(0, Number(form.discountPercentage) || 0));
  const finalPrice = Math.round(basePrice * (1 - discount / 100) * 100) / 100;

  function validateClient() {
    const next = {};
    if (!form.medicineId) next.medicineId = tr("اختر دواءً.", "Choose a medicine.");
    const pct = Number(form.discountPercentage);
    if (!Number.isFinite(pct) || pct < 0 || pct > 90) next.discountPercentage = tr("الخصم بين 0 و90%.", "Discount must be 0–90%.");
    const min = Number(form.minimumOrderQuantity);
    if (!Number.isInteger(min) || min < 1) next.minimumOrderQuantity = tr("أقل كمية أكبر من صفر.", "Minimum quantity must be at least 1.");
    if (!form.validFrom) next.validFrom = tr("تاريخ البداية مطلوب.", "Start date is required.");
    if (!form.validTo) next.validTo = tr("تاريخ النهاية مطلوب.", "End date is required.");
    if (form.validFrom && form.validTo && form.validFrom > form.validTo) next.validTo = tr("النهاية يجب أن تكون بعد البداية.", "End must be after start.");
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
      const payload = { ...form, discountPercentage: Number(form.discountPercentage), minimumOrderQuantity: Number(form.minimumOrderQuantity) };
      if (isEdit) await service.updateOffer(id, payload);
      else await service.createOffer(payload);
      toast.success(isEdit ? tr("حُفظ العرض.", "Offer updated.") : tr("أُنشئ العرض.", "Offer created."));
      router.push("/warehouse/offers");
    } catch (err) {
      setSaveError(err?.message ?? tr("تعذّر حفظ العرض.", "Offer could not be saved."));
    } finally {
      setBusy(false);
    }
  }

  if (isEdit && detail.loading) {
    return (
      <>
        <DashPageHead title={tr("تعديل عرض", "Edit offer")} />
        <DashPanel><DashRowsSkeleton rows={6} /></DashPanel>
      </>
    );
  }

  if (isEdit && (detail.error || !detail.data)) {
    return (
      <DashEmpty
        title={tr("العرض غير موجود", "Offer not found")}
        body={detail.error ?? tr("ربما المعرّف غير صحيح أو العرض محذوف في مساحة أخرى.", "The id may be invalid or the offer no longer exists.")}
        action={<DashButton as="link" href="/warehouse/offers">{tr("كل العروض", "All offers")}</DashButton>}
      />
    );
  }

  return (
    <>
      <DashPageHead
        title={isEdit ? tr("تعديل عرض", "Edit offer") : tr("إنشاء عرض جديد", "Create offer")}
        subtitle={tr(
          "العرض يضيف خصمًا زمنيًا للسعر الحالي. الربط بالدواء ثابت بعد الإنشاء كي لا تتغير هوية العرض.",
          "An offer adds a time-limited discount to the current price. The medicine link stays fixed after creation so the offer identity cannot drift.",
        )}
        breadcrumbs={[
          { label: tr("لوحة المخزن", "Warehouse overview"), href: "/warehouse/dashboard" },
          { label: tr("العروض", "Offers"), href: "/warehouse/offers" },
          { label: isEdit ? tr("تعديل", "Edit") : tr("جديد", "New") },
        ]}
        action={<Link href="/warehouse/offers" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> {tr("رجوع", "Back")}</Link>}
      />

      {saveError && <DashNotice tone="error" className="mb-4">{saveError}</DashNotice>}

      <form onSubmit={save} className="grid min-w-0 gap-5 xl:grid-cols-[1fr_350px]">
        <div className="min-w-0 space-y-5">
          <DashPanel title={tr("بيانات العرض", "Offer data")}>
            {catalog.error && <p role="alert" className="m-4 rounded border border-destructive/30 bg-soft-error p-3 text-xs text-destructive">{catalog.error}</p>}
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <DashField label={tr("الدواء *", "Medicine *")} error={errors.medicineId} className="sm:col-span-2" hint={isEdit ? tr("لا يمكن تغيير الدواء بعد إنشاء العرض.", "The medicine cannot change after creation.") : tr("اختر من كتالوج المخزن فقط.", "Choose from this warehouse catalogue only.")}>
                <DashSelect value={form.medicineId} onChange={(e) => set("medicineId", e.target.value)} disabled={isEdit || catalog.loading} required>
                  <option value="">{tr("اختر الدواء", "Choose a medicine")}</option>
                  {medicines.map((m) => (
                    <option key={m.id} value={m.medicineId}>{m.nameAr} — {m.name} ({m.strength})</option>
                  ))}
                </DashSelect>
              </DashField>
              <DashField label={tr("نسبة الخصم % *", "Discount % *")} error={errors.discountPercentage}>
                <DashInput type="number" min="0" max="90" step="1" value={form.discountPercentage} onChange={(e) => set("discountPercentage", e.target.value)} required />
              </DashField>
              <DashField label={tr("أقل كمية للطلب *", "Minimum order quantity *")} error={errors.minimumOrderQuantity}>
                <DashInput type="number" min="1" step="1" value={form.minimumOrderQuantity} onChange={(e) => set("minimumOrderQuantity", e.target.value)} required />
              </DashField>
              <DashField label={tr("تبدأ في *", "Starts *")} error={errors.validFrom}>
                <DashInput type="date" value={form.validFrom} onChange={(e) => set("validFrom", e.target.value)} required />
              </DashField>
              <DashField label={tr("تنتهي في *", "Ends *")} error={errors.validTo}>
                <DashInput type="date" value={form.validTo} onChange={(e) => set("validTo", e.target.value)} required />
              </DashField>
              <div className="sm:col-span-2">
                <DashCheckbox label={tr("العرض مفعّل", "Offer enabled")} checked={form.isActive} onChange={(e) => set("isActive", e.target.checked)} />
              </div>
            </div>
          </DashPanel>

          <DashPanel title={tr("معاينة السعر", "Price preview")}>
            <div className="grid gap-4 p-4 sm:grid-cols-3">
              <div><p className="text-[10px] text-muted-foreground">{tr("سعر القائمة", "List price")}</p><p className="mt-1 text-sm font-bold text-navy">{basePrice ? formatMoney(basePrice) : "—"}</p></div>
              <div><p className="text-[10px] text-muted-foreground">{tr("الخصم", "Discount")}</p><p className="mt-1 text-sm font-bold text-warning">{discount}%</p></div>
              <div><p className="text-[10px] text-muted-foreground">{tr("السعر النهائي", "Final price")}</p><p className="mt-1"><span className="text-lg font-bold text-teal">{basePrice ? formatMoney(finalPrice) : "—"}</span></p></div>
            </div>
            {selected && (
              <p className="border-t px-4 py-3 text-[10px] text-muted-foreground">
                {tr("المتاح حاليًا", "Currently available")}: <span className="font-bold text-navy">{formatCount(selected.availableQuantity)}</span> · {tr("الحد الأدنى للعرض", "Offer minimum")}: {formatCount(Number(form.minimumOrderQuantity) || 0)}
                {selected.availableQuantity < Number(form.minimumOrderQuantity) && (
                  <span className="mt-1 block text-warning">{tr("التوفر أقل من الحد الأدنى للعرض؛ قد لا يتمكن الصيدلي من إضافته.", "Availability is below the offer minimum; pharmacists may not be able to add it.")}</span>
                )}
              </p>
            )}
          </DashPanel>
        </div>

        <aside className="min-w-0 space-y-5">
          <DashPanel title={tr("الحفظ", "Save")}>
            <div className="space-y-3 p-4">
              <p className="text-[11px] leading-5 text-muted-foreground">
                {tr(
                  "لا يمكن إنشاء عرضين متعارضين لنفس الدواء. التعديل يحافظ على هوية العرض، ولا يُعيد تسعير الأصناف المحفوظة في الطلبات.",
                  "Two active/scheduled offers cannot overlap for the same medicine. Editing keeps the offer identity and never re-prices items in existing orders.",
                )}
              </p>
              <DashButton type="submit" className="w-full" disabled={busy || catalog.loading}>
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                {isEdit ? tr("حفظ العرض", "Save offer") : tr("إنشاء العرض", "Create offer")}
              </DashButton>
              <DashButton as="link" href="/warehouse/offers" variant="outline" className="w-full">{tr("إلغاء", "Cancel")}</DashButton>
            </div>
          </DashPanel>
          <DashPanel title={tr("ملخص", "Summary")}>
            <dl className="divide-y text-xs">
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("الدواء", "Medicine")}</dt><dd className="max-w-[60%] truncate font-semibold text-navy">{selected?.nameAr ?? "—"}</dd></div>
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("السعر النهائي", "Final price")}</dt><dd><DashMoney value={finalPrice} strong /></dd></div>
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("الحالة المتوقعة", "Expected status")}</dt><dd>{form.isActive ? tr("نشط/مجدول", "Active/scheduled") : tr("معطّل", "Inactive")}</dd></div>
            </dl>
          </DashPanel>
          <DashNotice tone="warning">{tr("البيانات تجريبية. لا تستخدم أسعارًا أو عروضًا حقيقية.", "Demo data. Do not use real prices or offers.")}</DashNotice>
        </aside>
      </form>
    </>
  );
}
