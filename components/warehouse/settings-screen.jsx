"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, LoaderCircle, RotateCcw, Save, ShieldOff, X } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useWarehouse } from "./warehouse-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import { isDemoEnabled } from "@/lib/auth/demo-mode";
import {
  DashButton,
  DashCheckbox,
  DashField,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
} from "@/components/dashboard/ui";

function ResetDialog({ busy, onClose, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="reset-title" className="w-full max-w-md border bg-card p-5 shadow-xl">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded bg-soft-warning text-warning"><AlertTriangle className="size-5" /></span>
          <div>
            <h2 id="reset-title" className="text-base font-bold text-navy">إعادة تعيين بيانات المخزن التجريبية؟</h2>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">
              سيُعاد كتالوج المخزن ومخزونه وعروضه وملفه وإشعاراته إلى القيم التجريبية. لن تُحذف طلبات الصيدليات، لكن أسعار الطلبات المحفوظة تبقى كما هي. لا يمكن التراجع.
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="إغلاق" className="ms-auto grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>إلغاء</DashButton>
          <DashButton type="button" variant="danger" onClick={onConfirm} disabled={busy}>{busy ? "جارٍ إعادة التعيين…" : "إعادة التعيين"}</DashButton>
        </div>
      </div>
    </div>
  );
}

export function WarehouseSettingsScreen() {
  const { service, refreshNotifications } = useWarehouse();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getSettings(), "warehouse-settings");
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const demoEnabled = isDemoEnabled();

  useEffect(() => {
    if (!data) return undefined;
    const timer = window.setTimeout(() => setForm({ ...data }), 0);
    return () => window.clearTimeout(timer);
  }, [data]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await service.updateSettings(form);
      toast.success("حُفظت إعدادات المخزن.");
      reload();
      await refreshNotifications();
    } catch (err) {
      toast.error(err?.message ?? "تعذّر حفظ الإعدادات.");
    } finally {
      setBusy(false);
    }
  }

  async function reset() {
    setResetBusy(true);
    try {
      await service.resetDemo();
      toast.success("أُعيدت بيانات المخزن التجريبية.");
      setResetOpen(false);
      reload();
      await refreshNotifications();
    } catch (err) {
      toast.error(err?.message ?? "تعذّرت إعادة التعيين.");
    } finally {
      setResetBusy(false);
    }
  }

  if (loading || (data && !form)) {
    return (
      <>
        <DashPageHead title={tr("إعدادات المخزن", "Warehouse settings")} />
        <DashPanel><DashRowsSkeleton rows={6} /></DashPanel>
      </>
    );
  }

  if (error || !form) {
    return (
      <DashPanel>
        <div className="p-8 text-center">
          <p className="text-sm font-bold text-navy">تعذّر تحميل الإعدادات</p>
          <p className="mt-1 text-xs text-muted-foreground">{error ?? "أعد تسجيل الدخول."}</p>
          <DashButton type="button" className="mt-4" onClick={reload}>إعادة المحاولة</DashButton>
        </div>
      </DashPanel>
    );
  }

  return (
    <>
      <DashPageHead
        title={tr("إعدادات المخزن", "Warehouse settings")}
        subtitle={tr(
          "تفضيلات الإشعارات في الواجهة. لا توجد رسائل بريد أو SMS في هذه النسخة؛ كل الإشعارات محلية داخل البوابة.",
          "In-app notification preferences. No email or SMS is sent in this demo; all notifications remain local to the portal.",
        )}
        breadcrumbs={[{ label: tr("لوحة المخزن", "Warehouse overview"), href: "/warehouse/dashboard" }, { label: tr("الإعدادات", "Settings") }]}
      />

      <form onSubmit={save} className="grid min-w-0 gap-5 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <DashPanel title={tr("الإشعارات", "Notifications")}>
            <div className="space-y-4 p-4">
              <DashCheckbox
                label={tr("تنبيه عند وصول طلب شراء جديد (pending / under_review)", "Alert when a new purchase order arrives (pending / under_review)")}
                checked={form.newOrderAlerts}
                onChange={(e) => set("newOrderAlerts", e.target.checked)}
              />
              <DashCheckbox
                label={tr("تنبيه عند انخفاض المخزون أو نفاده", "Alert when stock is low or out")}
                checked={form.lowStockAlerts}
                onChange={(e) => set("lowStockAlerts", e.target.checked)}
              />
              <DashCheckbox
                label={tr("تنبيه عند قرب انتهاء عروض المخزن", "Alert when warehouse offers are close to expiry")}
                checked={form.offerExpiryAlerts}
                onChange={(e) => set("offerExpiryAlerts", e.target.checked)}
              />
              <DashField label={tr("المنطقة الزمنية للعرض", "Display timezone")}>
                <DashSelect value={form.timezone} onChange={(e) => set("timezone", e.target.value)}>
                  <option value="Africa/Cairo">Africa/Cairo (demo)</option>
                </DashSelect>
              </DashField>
              <DashNotice tone="blue">
                {tr(
                  "إيقاف نوع تنبيه يمنع توليد تنبيهات جديدة من هذا النوع. الإشعارات الموجودة تبقى محفوظة كسجل.",
                  "Disabling an alert type prevents new notifications of that type. Existing notifications remain as history.",
                )}
              </DashNotice>
            </div>
          </DashPanel>

          <DashPanel title={tr("كلمة المرور", "Password")}>
            <div className="space-y-3 p-4">
              {demoEnabled && (
                <DashNotice tone="warning">
                  <ShieldOff className="mt-0.5 size-4 shrink-0" />
                  {tr(
                    "تغيير كلمة المرور غير مفعّل في النسخة التجريبية لأن المصادقة محلية وليست إنتاجية. الحساب الموثق يستخدم demo1234 فقط.",
                    "Password changes are disabled in the demo because authentication is local and non-production. The documented demo password remains demo1234.",
                  )}
                </DashNotice>
              )}
              <p className="text-[11px] leading-5 text-muted-foreground">
                {tr(
                  "عند ربط البوابة بخدمة مصادقة حقيقية، سيُستبدل هذا الجزء بنموذج تغيير كلمة مرور مع تحقق من الجلسة الحالية.",
                  "When connected to a real authentication service, this section will be replaced by a password-change form that verifies the current session.",
                )}
              </p>
            </div>
          </DashPanel>

          {demoEnabled && (
            <DashPanel title={tr("منطقة الخطر", "Danger zone")}>
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-xs font-bold text-navy">{tr("إعادة تعيين بيانات المخزن", "Reset warehouse data")}</p>
                  <p className="mt-1 max-w-xl text-[11px] leading-5 text-muted-foreground">
                    {tr(
                      "يعيد الكتالوج والمخزون والعروض والإعدادات والملف إلى الحالة التجريبية. لا يحذف طلبات الصيدليات ولا يغيّر مسارها.",
                      "Restores catalogue, inventory, offers, settings, and profile to demo seed values. It does not delete pharmacy orders or change their flow.",
                    )}
                  </p>
                </div>
                <DashButton type="button" variant="outline" onClick={() => setResetOpen(true)}>
                  <RotateCcw className="size-4" /> {tr("إعادة التعيين", "Reset demo")}
                </DashButton>
              </div>
            </DashPanel>
          )}
        </div>

        <aside className="min-w-0 space-y-5">
          <DashPanel title={tr("الحفظ", "Save")}>
            <div className="space-y-3 p-4">
              <DashButton type="submit" className="w-full" disabled={busy}>
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />} {tr("حفظ الإعدادات", "Save settings")}
              </DashButton>
              <DashButton as="link" href="/warehouse/profile" variant="outline" className="w-full">{tr("بيانات المخزن", "Warehouse profile")}</DashButton>
            </div>
          </DashPanel>
          <DashNotice tone="warning">
            {tr(
              "لا تُخزَّن أي أسرار أو مفاتيح API. كل التفضيلات محلية داخل المتصفح.",
              "No secrets or API keys are stored. All preferences are local to the browser.",
            )}
          </DashNotice>
        </aside>
      </form>

      {demoEnabled && resetOpen && <ResetDialog busy={resetBusy} onClose={() => setResetOpen(false)} onConfirm={reset} />}
    </>
  );
}
