"use client";

import { useEffect, useState } from "react";
import { Building2, LoaderCircle, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { validateProfile } from "@/lib/pharmacist/utils/validation";
import { PhBadge, PhButton, PhEmpty, PhField, PhInput, PhNotice, PhPageHead, PhPanel, PhRowsSkeleton } from "./ui";
import { isDemoEnabled } from "@/lib/auth/demo-mode";

export function ProfileScreen() {
  const { service, resetDemo, session } = usePharmacist();
  const { data, loading, error, reload } = useAsyncData(() => service.getProfile(), "profile");
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!data) return undefined;
    // Deferred hydration of the editable form from service data.
    const id = window.setTimeout(() => setForm({ ...data }), 0);
    return () => window.clearTimeout(id);
  }, [data]);

  async function save(event) {
    event.preventDefault();
    const valid = validateProfile(form);
    setErrors(valid.errors);
    if (!valid.ok) return;
    setBusy(true);
    try {
      await service.updateProfile(form);
      toast.success("حُفظت بيانات الصيدلية محليًا في المتصفح.");
      reload();
    } catch (err) {
      toast.error(err?.message ?? "تعذّر حفظ البيانات.");
    } finally {
      setBusy(false);
    }
  }

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <>
      <PhPageHead
        title="ملف الصيدلية"
        subtitle="بيانات عرض قابلة للتعديل محليًا — لا تُنشر ولا تُرسل لأي جهة."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "الملف والصيدلية" }]}
      />

      <PhNotice tone="warning" className="mb-5">
        جميع البيانات أدناه وهمية، بما في ذلك رقم الترخيص ورقم الهاتف. أي تعديل يُحفظ في متصفحك فقط.
      </PhNotice>

      {loading ? (
        <PhPanel><PhRowsSkeleton rows={6} /></PhPanel>
      ) : error || !form ? (
        <PhEmpty title="تعذّر تحميل الملف" body={error ?? "لا توجد بيانات ملف."} action={<PhButton onClick={reload}>إعادة المحاولة</PhButton>} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
          <PhPanel title="شعار الصيدلية">
            <div className="flex flex-col items-center gap-3 p-6 text-center">
              <span className="grid size-20 place-items-center rounded bg-soft-blue text-brand-blue">
                <Building2 className="size-9" />
              </span>
              <p className="text-sm font-bold text-navy">{form.name}</p>
              <p className="text-[11px] text-muted-foreground">{session?.email ?? "حساب تجريبي"}</p>
              <PhBadge tone="muted">بيانات تجريبية</PhBadge>
            </div>
          </PhPanel>

          <PhPanel title="تعديل البيانات">
            <form onSubmit={save} className="grid gap-4 p-4 md:grid-cols-2">
              <PhField label="اسم الصيدلية" error={errors.name}>
                <PhInput value={form.name} onChange={(e) => set("name", e.target.value)} />
              </PhField>
              <PhField label="اسم الصيدلي" error={errors.pharmacistName}>
                <PhInput value={form.pharmacistName} onChange={(e) => set("pharmacistName", e.target.value)} />
              </PhField>
              <PhField label="رقم الهاتف" error={errors.phone}>
                <PhInput dir="ltr" value={form.phone} onChange={(e) => set("phone", e.target.value)} className="text-start" />
              </PhField>
              <PhField label="البريد الإلكتروني" error={errors.email}>
                <PhInput type="email" dir="ltr" value={form.email} onChange={(e) => set("email", e.target.value)} className="text-start" />
              </PhField>
              <PhField label="العنوان" error={errors.address} className="md:col-span-2">
                <PhInput value={form.address} onChange={(e) => set("address", e.target.value)} />
              </PhField>
              <PhField label="رقم الترخيص (وهمي)" error={errors.licenseNumber}>
                <PhInput dir="ltr" value={form.licenseNumber} onChange={(e) => set("licenseNumber", e.target.value)} className="text-start" />
              </PhField>
              <PhField label="ساعات العمل" error={errors.workingHours}>
                <PhInput value={form.workingHours} onChange={(e) => set("workingHours", e.target.value)} />
              </PhField>
              <div className="md:col-span-2">
                <PhButton type="submit" disabled={busy}>
                  {busy ? <LoaderCircle className="size-4 animate-spin" /> : null} حفظ التغييرات محليًا
                </PhButton>
              </div>
            </form>
          </PhPanel>
        </div>
      )}

      {isDemoEnabled() && (
        <PhPanel title="إعادة ضبط العرض التجريبي" className="mt-5">
          <div className="space-y-3 p-4">
            <p className="text-xs leading-6 text-muted-foreground">
              يعيد هذا الإجراء بيانات الصيدلي إلى حالتها الأصلية: الطلبات الاثنا عشر، العروض، والإشعارات، ويحذف التعديلات المحلية. لا يمس بيانات واجهة المريض.
            </p>
            {confirmReset ? (
              <div className="flex flex-wrap gap-2" role="group" aria-label="تأكيد إعادة الضبط">
                <PhButton variant="danger" size="sm" onClick={async () => { await resetDemo(); setConfirmReset(false); reload(); toast.success("أُعيدت بيانات العرض التجريبي."); }}>تأكيد الإعادة</PhButton>
                <PhButton variant="outline" size="sm" onClick={() => setConfirmReset(false)}>إلغاء</PhButton>
              </div>
            ) : (
              <PhButton variant="outline" size="sm" onClick={() => setConfirmReset(true)}><RotateCcw className="size-3.5" /> إعادة الضبط</PhButton>
            )}
          </div>
        </PhPanel>
      )}
    </>
  );
}
