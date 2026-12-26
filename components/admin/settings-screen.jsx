"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  LoaderCircle,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { isDemoEnabled } from "@/lib/auth/demo-mode";
import { formatDate } from "@/lib/pharmacist/utils/pricing";
import { hasPermission, PERMISSIONS, ADMIN_ROLE_LABEL } from "@/lib/admin/permissions";
import { useAdmin } from "./admin-provider";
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
  DashRowsSkeleton,
  DashTextarea,
} from "@/components/dashboard/ui";

function PermissionComparison({ tr }) {
  const rows = [
    { permission: PERMISSIONS.SETTINGS_MANAGE, ar: "تعديل إعدادات المنصة", en: "Edit platform settings" },
    { permission: PERMISSIONS.ACTIVITY_EXPORT, ar: "تصدير سجل النشاط", en: "Export activity log" },
    { permission: PERMISSIONS.USERS_ROLES, ar: "تعديل أدوار المستخدمين", en: "Change user roles" },
    { permission: PERMISSIONS.USERS_UPDATE, ar: "تعديل حالة المستخدمين", en: "Change user status" },
    { permission: PERMISSIONS.CATEGORIES_MANAGE, ar: "إدارة التصنيفات", en: "Manage categories" },
    { permission: PERMISSIONS.ORDERS_VIEW, ar: "مراقبة الطلبات", en: "Monitor orders" },
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-xs">
        <thead className="border-b bg-muted/50 text-muted-foreground">
          <tr>
            <th className="px-3 py-2 text-start font-semibold">{tr("الصلاحية", "Permission")}</th>
            <th className="px-3 py-2 text-center font-semibold">{ADMIN_ROLE_LABEL.admin}</th>
            <th className="px-3 py-2 text-center font-semibold">{ADMIN_ROLE_LABEL.super_admin}</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={row.permission}>
              <td className="px-3 py-2.5">
                <span className="font-semibold text-navy">{tr(row.ar, row.en)}</span>
                <span className="block font-brand text-[9px] text-muted-foreground" dir="ltr">{row.permission}</span>
              </td>
              <td className="px-3 py-2.5 text-center">
                {hasPermission("admin", row.permission) ? <CheckCircle2 className="mx-auto size-4 text-teal" aria-label={tr("متاح", "Allowed")} /> : <X className="mx-auto size-4 text-muted-foreground" aria-label={tr("غير متاح", "Not allowed")} />}
              </td>
              <td className="px-3 py-2.5 text-center">
                {hasPermission("super_admin", row.permission) ? <CheckCircle2 className="mx-auto size-4 text-teal" aria-label={tr("متاح", "Allowed")} /> : <X className="mx-auto size-4 text-muted-foreground" aria-label={tr("غير متاح", "Not allowed")} />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SettingsForm({ initial, readOnly, busy, error, onSave, tr }) {
  const [form, setForm] = useState({
    platformName: initial.platformName ?? "",
    supportEmail: initial.supportEmail ?? "",
    supportPhone: initial.supportPhone ?? "",
    defaultCurrency: initial.defaultCurrency ?? "EGP",
    taxRate: initial.taxRate ?? 14,
    defaultShippingFee: initial.defaultShippingFee ?? 25,
    activityRetentionDays: initial.activityRetentionDays ?? 180,
    platformNotice: initial.platformNotice ?? "",
  });

  function submit(event) {
    event.preventDefault();
    if (!readOnly) onSave(form);
  }

  const inputDisabled = readOnly || busy;

  return (
    <form onSubmit={submit} className="space-y-4 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <DashField label={tr("اسم المنصة", "Platform name")} hint={tr("يظهر في ملخص الإدارة.", "Shown in the admin summary.")}>
          <DashInput value={form.platformName} onChange={(e) => setForm((f) => ({ ...f, platformName: e.target.value }))} disabled={inputDisabled} required maxLength={80} />
        </DashField>
        <DashField label={tr("بريد الدعم", "Support email")} hint={tr("عنوان وهمي للعرض فقط.", "Demo-only address.")}>
          <DashInput type="email" dir="ltr" className="text-start" value={form.supportEmail} onChange={(e) => setForm((f) => ({ ...f, supportEmail: e.target.value }))} disabled={inputDisabled} required />
        </DashField>
        <DashField label={tr("مدة الاحتفاظ بسجل النشاط (أيام)", "Activity retention (days)")} hint={tr("بين 7 و3650 يومًا.", "Between 7 and 3650 days.")}>
          <DashInput
            type="number"
            min={7}
            max={3650}
            value={form.activityRetentionDays}
            onChange={(e) => setForm((f) => ({ ...f, activityRetentionDays: e.target.value }))}
            disabled={inputDisabled}
            required
          />
        </DashField>
        <DashField label={tr("رقم الدعم", "Support phone")} hint={tr("رقم وهمي للعرض فقط.", "Demo-only number.")}>
          <DashInput dir="ltr" className="text-start" value={form.supportPhone} onChange={(e) => setForm((f) => ({ ...f, supportPhone: e.target.value }))} disabled={inputDisabled} maxLength={30} />
        </DashField>
        <DashField label={tr("العملة الافتراضية", "Default currency")} hint={tr("رمز العملة المعتمد.", "Currency code used across the platform.")}>
          <DashInput dir="ltr" className="text-start" value={form.defaultCurrency} onChange={(e) => setForm((f) => ({ ...f, defaultCurrency: e.target.value }))} disabled={inputDisabled} maxLength={10} />
        </DashField>
        <DashField label={tr("معدل الضريبة (%)", "Tax rate (%)")} hint={tr("مثال: 14.", "Example: 14.")}>
          <DashInput type="number" min="0" max="100" value={form.taxRate} onChange={(e) => setForm((f) => ({ ...f, taxRate: Number(e.target.value) || 0 }))} disabled={inputDisabled} required />
        </DashField>
        <DashField label={tr("رسوم التوصيل الافتراضية", "Default shipping fee")} hint={tr("مثال: 25 ج.م.", "Example: 25 EGP.")}>
          <DashInput type="number" min="0" value={form.defaultShippingFee} onChange={(e) => setForm((f) => ({ ...f, defaultShippingFee: Number(e.target.value) || 0 }))} disabled={inputDisabled} required />
        </DashField>
        <div className="flex items-end">
          <div className="w-full rounded border bg-muted/30 px-3 py-2 text-[10px] leading-5 text-muted-foreground">
            {tr("آخر تحديث محفوظ:", "Last saved update:")} {initial.updatedAt ? formatDate(initial.updatedAt) : "—"}
          </div>
        </div>
      </div>
      <DashField label={tr("ملاحظة المنصة", "Platform notice")} hint={tr("تظهر أعلى لوحة المنصة. حد أقصى 500 حرف.", "Displayed at the top of the platform dashboard. Maximum 500 characters.")}>
        <DashTextarea value={form.platformNotice} onChange={(e) => setForm((f) => ({ ...f, platformNotice: e.target.value }))} disabled={inputDisabled} maxLength={500} rows={3} />
      </DashField>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] text-muted-foreground">{form.platformNotice.length} / 500</p>
        {readOnly ? (
          <DashBadge tone="warning">{tr("قراءة فقط لدورك الحالي", "Read-only for your role")}</DashBadge>
        ) : (
          <DashButton type="submit" disabled={busy}>
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
            {busy ? tr("جارٍ الحفظ…", "Saving…") : tr("حفظ الإعدادات", "Save settings")}
          </DashButton>
        )}
      </div>
      {error && <p role="alert" className="rounded border border-destructive/30 bg-soft-error px-3 py-2 text-xs font-semibold text-destructive">{error}</p>}
    </form>
  );
}

function ResetDialog({ busy, onCancel, onConfirm, tr }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/50 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="reset-admin-title" className="w-full max-w-md border bg-card shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <h2 id="reset-admin-title" className="flex items-center gap-2 text-base font-bold text-navy"><AlertTriangle className="size-4 text-warning" /> {tr("استعادة بيانات الإدارة", "Reset admin demo data")}</h2>
          <button type="button" onClick={onCancel} disabled={busy} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <div className="space-y-3 p-4 text-xs leading-6">
          <p>{tr("ستُعاد حسابات الإدارة والصيدليات والمخازن والتصنيفات والإشعارات والإعدادات إلى بيانات البداية.", "Admin accounts, pharmacies, warehouses, categories, notifications, and settings will return to seed data.")}</p>
          <p className="font-semibold text-warning">{tr("لن تُحذف طلبات المرضى أو طلبات التوريد، لكن ستختفي تعديلات الإدارة التجريبية.", "Patient orders and supply orders are not deleted, but demo admin changes will be lost.")}</p>
        </div>
        <div className="flex justify-end gap-2 border-t p-4">
          <DashButton type="button" variant="outline" onClick={onCancel} disabled={busy}>{tr("إلغاء", "Cancel")}</DashButton>
          <DashButton type="button" onClick={onConfirm} disabled={busy}>
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}
            {busy ? tr("جارٍ الاستعادة…", "Resetting…") : tr("استعادة الآن", "Reset now")}
          </DashButton>
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsScreen() {
  const { service, session, can } = useAdmin();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getSettings(), "admin-settings");
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const canManage = can(PERMISSIONS.SETTINGS_MANAGE);
  const canExport = can(PERMISSIONS.ACTIVITY_EXPORT);

  async function save(payload) {
    setSaveBusy(true);
    setSaveError(null);
    try {
      await service.updateSettings(payload);
      toast.success(tr("حُفظت إعدادات المنصة التجريبية.", "Demo platform settings saved."));
      reload();
    } catch (err) {
      setSaveError(err?.message ?? tr("تعذّر حفظ الإعدادات.", "Settings could not be saved."));
    } finally {
      setSaveBusy(false);
    }
  }

  async function resetDemo() {
    setResetBusy(true);
    try {
      await service.resetAdminDemo();
      toast.success(tr("استُعيدت بيانات الإدارة التجريبية. الطلبات لم تُمس.", "Admin demo data reset. Orders were untouched."));
      setResetOpen(false);
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّرت الاستعادة.", "Reset failed."));
    } finally {
      setResetBusy(false);
    }
  }

  return (
    <>
      <DashPageHead
        title={tr("إعدادات المنصة", "Platform settings")}
        subtitle={tr(
          "إعدادات عرض محلية للمنصة. يمكن لكل أدوار الإدارة قراءتها، بينما الحفظ متاح لمدير المنصة الأعلى فقط وفق خدمة الصلاحيات.",
          "Local demo platform settings. Both admin roles can read them, while saving is Super Admin only according to the permission-checked service.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("إعدادات المنصة", "Settings") }]}
        action={
          <DashBadge tone={canManage ? "teal" : "warning"}>
            {canManage ? tr("قابل للتعديل", "Editable") : tr("قراءة فقط", "Read-only")}
          </DashBadge>
        }
      />

      {error && (
        <DashEmpty
          title={tr("تعذّر تحميل الإعدادات", "Settings could not be loaded")}
          body={error}
          action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
        />
      )}

      {loading && <DashPanel><DashRowsSkeleton rows={6} /></DashPanel>}

      {!loading && data && (
        <div className="grid min-w-0 gap-5 xl:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-5">
            <DashPanel
              title={tr("الإعدادات العامة", "General settings")}
              subtitle={tr("كل القيم وهمية ومحفوظة في مساحة الإدارة فقط.", "All values are fictional and stored only in the admin namespace.")}
            >
              {!canManage && (
                <div className="border-b p-4">
                  <DashNotice tone="warning">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                    {tr(
                      "دورك يرى الإعدادات فقط. الحفظ متاح لمدير المنصة الأعلى، ولو أُرسلت العملية مباشرة سترفضها الخدمة.",
                      "Your role can view settings only. Saving is Super Admin only; a direct call would be rejected by the service.",
                    )}
                  </DashNotice>
                </div>
              )}
              <SettingsForm
                key={`${data.updatedAt}-${canManage}`}
                initial={data}
                readOnly={!canManage}
                busy={saveBusy}
                error={saveError}
                onSave={save}
                tr={tr}
              />
            </DashPanel>

            <DashPanel
              title={tr("مقارنة الصلاحيات", "Permission comparison")}
              subtitle={tr("نموذج صلاحيات تجريبي، وليس سياسة إنتاجية معتمدة.", "Demo permission model, not an approved production policy.")}
            >
              <PermissionComparison tr={tr} />
            </DashPanel>

            <DashNotice tone="blue">
              <Settings className="mt-0.5 size-4 shrink-0" />
              {tr(
                "لا توجد تكاملات دفع أو بريد أو رسائل أو GPS. لا تُرسل أي إعدادات خارج المتصفح، ولا توفر هذه الشاشة صلاحيات إنتاجية.",
                "There are no payment, email, messaging, or GPS integrations. No settings leave the browser, and this screen grants no production permissions.",
              )}
            </DashNotice>
          </div>

          <aside className="min-w-0 space-y-5">
            <DashPanel title={tr("جلسة الإدارة", "Admin session")}>
              <div className="space-y-3 p-4 text-xs">
                <div>
                  <p className="text-[10px] text-muted-foreground">{tr("الحساب", "Account")}</p>
                  <p className="mt-0.5 font-semibold text-navy" dir="ltr">{session?.email}</p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">{tr("الدور", "Role")}</p>
                  <p className="mt-0.5 font-semibold text-navy">{ADMIN_ROLE_LABEL[session?.adminRole] ?? "—"}</p>
                </div>
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  <DashBadge tone={canManage ? "teal" : "muted"}>{tr("settings.manage", "settings.manage")}: {canManage ? tr("متاح", "allowed") : tr("غير متاح", "denied")}</DashBadge>
                  <DashBadge tone={canExport ? "teal" : "muted"}>{tr("activity.export", "activity.export")}: {canExport ? tr("متاح", "allowed") : tr("غير متاح", "denied")}</DashBadge>
                </div>
              </div>
            </DashPanel>

            {isDemoEnabled() && (
              <DashPanel title={tr("أدوات العرض", "Demo tools")}>
                <div className="space-y-3 p-4">
                  <p className="text-[10px] leading-5 text-muted-foreground">
                    {tr(
                      "الاستعادة تعيد بيانات الإدارة التجريبية فقط. لا تمس جلسات البوابات ولا مستودعي الطلبات.",
                      "Reset restores only demo admin data. It does not touch portal sessions or either order repository.",
                    )}
                  </p>
                  {canManage ? (
                    <DashButton type="button" variant="outline" className="w-full" onClick={() => setResetOpen(true)}>
                      <RotateCcw className="size-3.5" /> {tr("استعادة بيانات الإدارة", "Reset admin demo data")}
                    </DashButton>
                  ) : (
                    <p className="rounded border bg-muted/30 px-3 py-2 text-[10px] text-muted-foreground">{tr("الاستعادة متاحة لمدير المنصة الأعلى فقط.", "Reset is Super Admin only.")}</p>
                  )}
                </div>
              </DashPanel>
            )}

            <DashPanel title={tr("حدود النسخة", "Version limits")}>
              <ul className="space-y-2 p-4 text-[10px] leading-5 text-muted-foreground">
                <li className="flex items-start gap-2"><SlidersHorizontal className="mt-0.5 size-3.5 shrink-0" />{tr("الإعدادات محلية ولا تُطبق على أنظمة خارجية.", "Settings are local and apply to no external system.")}</li>
                <li className="flex items-start gap-2"><Download className="mt-0.5 size-3.5 shrink-0" />{tr("تصدير النشاط من صفحة سجل النشاط.", "Activity export lives on the activity page.")}</li>
                <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-3.5 shrink-0" />{tr("لا تعديل على طلبات المرضى أو التوريد.", "No mutation of patient or supply orders.")}</li>
              </ul>
            </DashPanel>
          </aside>
        </div>
      )}

      <p className="mt-4 text-[10px] text-muted-foreground">
        {tr(
          "اسم المنصة وبريد الدعم والملاحظة كلها بيانات عرض وهمية. لا تستخدم أي بيانات شخصية حقيقية في هذه الشاشة.",
          "Platform name, support email, and notice are fictional demo values. Do not enter real personal data in this screen.",
        )}
      </p>

      {isDemoEnabled() && resetOpen && (
        <ResetDialog
          busy={resetBusy}
          onCancel={() => setResetOpen(false)}
          onConfirm={resetDemo}
          tr={tr}
        />
      )}
    </>
  );
}
