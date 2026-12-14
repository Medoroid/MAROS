"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, Save, ShieldCheck, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useWarehouse } from "./warehouse-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashButton,
  DashField,
  DashInput,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashStatus,
} from "@/components/dashboard/ui";

export function WarehouseProfileScreen() {
  const { service } = useWarehouse();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getProfile(), "warehouse-profile");
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!data) return undefined;
    const timer = window.setTimeout(() => setForm({ ...data }), 0);
    return () => window.clearTimeout(timer);
  }, [data]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function save(event) {
    event.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "اسم المخزن مطلوب.";
    if (!form.legalName.trim()) next.legalName = "الاسم التجاري مطلوب.";
    if (!form.contactPerson.trim()) next.contactPerson = "مسؤول الحساب مطلوب.";
    if (!form.phone.trim()) next.phone = "رقم التواصل مطلوب.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = "البريد الإلكتروني غير صالح.";
    if (!form.address.trim()) next.address = "العنوان مطلوب.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await service.updateProfile(form);
      toast.success("حُفظت بيانات المخزن التجريبية.");
      reload();
    } catch (err) {
      toast.error(err?.message ?? "تعذّر حفظ البيانات.");
    } finally {
      setBusy(false);
    }
  }

  if (loading || (data && !form)) {
    return (
      <>
        <DashPageHead title={tr("بيانات المخزن", "Warehouse profile")} />
        <DashPanel><DashRowsSkeleton rows={7} /></DashPanel>
      </>
    );
  }

  if (error || !form) {
    return (
      <DashPanel>
        <div className="p-8 text-center">
          <p className="text-sm font-bold text-navy">تعذّر تحميل بيانات المخزن</p>
          <p className="mt-1 text-xs text-muted-foreground">{error ?? "أعد تسجيل الدخول."}</p>
          <DashButton type="button" className="mt-4" onClick={reload}>إعادة المحاولة</DashButton>
        </div>
      </DashPanel>
    );
  }

  return (
    <>
      <DashPageHead
        title={tr("بيانات المخزن", "Warehouse profile")}
        subtitle={tr(
          "بيانات الحساب التجريبي للمخزن w1. تعديلها لا يغيّر هوية الجلسة ولا صلاحياتها.",
          "Profile data for demo warehouse w1. Edits do not change the session identity or permissions.",
        )}
        breadcrumbs={[{ label: tr("لوحة المخزن", "Warehouse overview"), href: "/warehouse/dashboard" }, { label: tr("الملف", "Profile") }]}
        action={<DashStatus status={form.accountStatus} label={form.accountStatus === "active" ? tr("حساب نشط", "Active account") : form.accountStatus} />}
      />

      {data?.isDemo && (
        <DashNotice tone="warning" className="mb-4">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" />
          {tr(
            "هذه بيانات عرض وهمية. لا تُدخل عنوانًا حقيقيًا أو رقم هاتف حقيقيًا أو بيانات ترخيص حقيقية.",
            "This is fictional demo data. Do not enter a real address, real phone number, or real license information.",
          )}
        </DashNotice>
      )}

      <form onSubmit={save} className="grid min-w-0 gap-5 xl:grid-cols-[1fr_330px]">
        <DashPanel title={tr("البيانات الأساسية", "Basic details")}>
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            <DashField label={tr("اسم المخزن *", "Warehouse name *")} error={errors.name}><DashInput value={form.name} onChange={(e) => set("name", e.target.value)} required /></DashField>
            <DashField label={tr("الاسم التجاري *", "Legal name *")} error={errors.legalName}><DashInput value={form.legalName} onChange={(e) => set("legalName", e.target.value)} required /></DashField>
            <DashField label={tr("مسؤول الحساب *", "Contact person *")} error={errors.contactPerson}><DashInput value={form.contactPerson} onChange={(e) => set("contactPerson", e.target.value)} required /></DashField>
            <DashField label={tr("ساعات العمل", "Working hours")}><DashInput value={form.workingHours} onChange={(e) => set("workingHours", e.target.value)} /></DashField>
            <DashField label={tr("رقم التواصل *", "Contact number *")} error={errors.phone}><DashInput dir="ltr" className="text-start" value={form.phone} onChange={(e) => set("phone", e.target.value)} required /></DashField>
            <DashField label={tr("البريد الإلكتروني *", "Email *")} error={errors.email}><DashInput dir="ltr" className="text-start" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required /></DashField>
            <DashField label={tr("المنطقة", "Area")}><DashInput value={form.area} onChange={(e) => set("area", e.target.value)} /></DashField>
            <DashField label={tr("المدينة", "City")}><DashInput value={form.city} onChange={(e) => set("city", e.target.value)} /></DashField>
            <DashField label={tr("العنوان *", "Address *")} className="sm:col-span-2" error={errors.address}><DashInput value={form.address} onChange={(e) => set("address", e.target.value)} required /></DashField>
          </div>
        </DashPanel>

        <aside className="min-w-0 space-y-5">
          <DashPanel title={tr("بيانات ثابتة", "Read-only details")}>
            <dl className="divide-y text-xs">
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("معرّف المخزن", "Warehouse ID")}</dt><dd className="font-brand">{form.id}</dd></div>
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("رقم الترخيص", "License")}</dt><dd className="font-brand text-[10px]">{form.licenseNumber}</dd></div>
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("نوع الحساب", "Account type")}</dt><dd>{tr("عرض تجريبي", "Demo")}</dd></div>
              <div className="flex justify-between gap-2 px-4 py-2.5"><dt className="text-muted-foreground">{tr("آخر تحديث", "Updated")}</dt><dd>{new Date(form.updatedAt).toLocaleDateString("ar-EG")}</dd></div>
            </dl>
          </DashPanel>
          <DashPanel title={tr("الحفظ", "Save")}>
            <div className="space-y-3 p-4">
              <DashButton type="submit" className="w-full" disabled={busy}>
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />} {tr("حفظ البيانات", "Save profile")}
              </DashButton>
              <DashButton as="link" href="/warehouse/settings" variant="outline" className="w-full">{tr("إعدادات المخزن", "Warehouse settings")}</DashButton>
            </div>
          </DashPanel>
          <DashNotice tone="blue">
            <Warehouse className="mt-0.5 size-4 shrink-0" />
            {tr("هذه البوابة تتعامل مع المخزن w1 فقط. لا توجد بيانات أو صلاحيات لمخازن أخرى.", "This portal operates on warehouse w1 only. No other warehouse data or permissions are exposed.")}
          </DashNotice>
        </aside>
      </form>
    </>
  );
}
