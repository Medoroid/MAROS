"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ClipboardList, PackageCheck, ShieldCheck, Store, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashButton,
  DashBadge,
  DashEmpty,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashStatus,
  DashTable,
} from "@/components/dashboard/ui";
import { ACTION_LABEL, EntityStatus, ROLE_LABEL, ROLE_TONE, StatusChangeForm } from "./shared";

export function AdminUserDetailsScreen() {
  const { id } = useParams();
  const { service, session } = useAdmin();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getUser(id), `admin-user-${id}`);
  const [busy, setBusy] = useState(false);

  async function changeStatus(status) {
    setBusy(true);
    try {
      await service.updateUserStatus(data.user.id, status);
      toast.success(tr("حُدّثت حالة المستخدم التجريبي.", "Demo user status updated."));
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر تغيير الحالة.", "Status could not be changed."));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <>
        <DashPageHead title={tr("تفاصيل المستخدم", "User details")} />
        <DashPanel><DashRowsSkeleton rows={7} /></DashPanel>
      </>
    );
  }

  if (error || !data) {
    return (
      <DashEmpty
        title={tr("المستخدم غير موجود", "User not found")}
        body={error ?? tr("ربما المعرّف غير صحيح.", "The id may be invalid.")}
        action={<DashButton as="link" href="/admin/users">{tr("كل المستخدمين", "All users")}</DashButton>}
      />
    );
  }

  const { user, linked, stats, orders } = data;
  const isSelf = user.email === session?.email;
  const protectedAdmin = user.role === "admin";
  const disabledReason = isSelf
    ? tr("لا يمكنك تغيير حالة حسابك الحالي.", "You cannot change your current account.")
    : protectedAdmin
      ? tr("حسابات الإدارة محمية من تغيير الحالة في هذا العرض.", "Admin accounts are protected from status changes in this demo.")
      : null;

  return (
    <>
      <DashPageHead
        title={user.name}
        subtitle={user.email}
        breadcrumbs={[
          { label: tr("الإدارة", "Admin") },
          { label: tr("المستخدمون", "Users"), href: "/admin/users" },
          { label: tr("تفاصيل المستخدم", "User details") },
        ]}
        action={<Link href="/admin/users" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> {tr("رجوع", "Back")}</Link>}
      />

      <div className="grid min-w-0 gap-5 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="border bg-card p-4">
              <p className="text-[10px] text-muted-foreground">{tr("طلبات المرضى", "Patient orders")}</p>
              <p className="tabular mt-1 text-xl font-bold text-navy">{stats.patientOrders}</p>
              <p className="text-[10px] text-muted-foreground">{formatMoney(stats.patientValue)}</p>
            </div>
            <div className="border bg-card p-4">
              <p className="text-[10px] text-muted-foreground">{tr("طلبات التوريد", "Supply orders")}</p>
              <p className="tabular mt-1 text-xl font-bold text-navy">{stats.supplyOrders}</p>
              <p className="text-[10px] text-muted-foreground">{formatMoney(stats.supplyValue)}</p>
            </div>
            <div className="border bg-card p-4">
              <p className="text-[10px] text-muted-foreground">{tr("الحالة", "Status")}</p>
              <div className="mt-2"><EntityStatus status={user.status} /></div>
              <p className="mt-1 text-[10px] text-muted-foreground">{tr("آخر دخول", "Last login")}: {user.lastLoginAt ? formatDate(user.lastLoginAt) : tr("لا يوجد", "None")}</p>
            </div>
          </div>

          <DashPanel title={tr("بيانات الحساب", "Account details")}>
            <dl className="grid text-xs sm:grid-cols-2">
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("المعرّف", "ID")}</dt><dd className="mt-0.5 font-brand text-[11px] text-navy">{user.id}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("الدور", "Role")}</dt><dd className="mt-0.5"><DashBadge tone={ROLE_TONE[user.role]}>{ROLE_LABEL[user.role] ?? user.role}</DashBadge>{user.adminRole && <span className="ms-2 text-[10px] text-muted-foreground">{user.adminRole}</span>}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("الهاتف", "Phone")}</dt><dd className="mt-0.5 font-brand text-[11px]" dir="ltr">{user.phone}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("الجهة المرتبطة", "Linked entity")}</dt><dd className="mt-0.5 font-semibold text-navy">{user.linkedLabel || "—"}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("تاريخ الإنشاء", "Created")}</dt><dd className="mt-0.5 text-navy">{formatDate(user.createdAt)}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("آخر دخول", "Last login")}</dt><dd className="mt-0.5 text-navy">{user.lastLoginAt ? formatDate(user.lastLoginAt) : tr("لم يدخل بعد", "Never")}</dd></div>
            </dl>
            {linked && (
              <div className="border-t p-4">
                <p className="mb-2 flex items-center gap-2 text-[11px] font-bold text-navy">
                  {user.role === "warehouse" ? <Warehouse className="size-4" /> : <Store className="size-4" />}
                  {tr("الجهة المرتبطة", "Linked organisation")}
                </p>
                <p className="text-xs font-semibold text-navy">{linked.nameAr ?? linked.name}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{linked.area} · {linked.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <EntityStatus status={linked.status} />
                  <Link href={user.role === "warehouse" ? `/admin/warehouses/${linked.id}` : `/admin/pharmacies/${linked.id}`} className="text-[11px] font-bold text-brand-blue">
                    {tr("فتح ملف الجهة", "Open organisation")}
                  </Link>
                </div>
              </div>
            )}
          </DashPanel>

          <DashPanel title={tr("طلبات المريض المرتبطة", "Linked patient orders")} subtitle={tr("مراقبة للقراءة فقط — لا يمكن تغيير حالة الطلبات من الإدارة.", "Read-only monitoring — admin cannot change order state.")}>
            {orders.patient.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات مرضى مرتبطة.", "No linked patient orders.")}</p>
            ) : (
              <DashTable headers={[tr("الطلب", "Order"), tr("الحالة", "Status"), tr("قرار الصيدلية", "Pharmacy decision"), tr("القيمة", "Value"), tr("التاريخ", "Date")]} minWidth={640}>
                {orders.patient.slice(0, 8).map((order) => (
                  <tr key={order.id}>
                    <td className="px-3 py-2.5 font-bold text-navy">{order.orderNumber}</td>
                    <td className="px-3 py-2.5"><DashStatus status={order.status} label={order.statusLabel} /></td>
                    <td className="px-3 py-2.5"><DashStatus status={order.pharmacyDecision === "pending" ? "pending" : order.pharmacyDecision === "accepted" ? "approved" : "rejected"} label={order.decisionLabel} /></td>
                    <td className="px-3 py-2.5">{formatMoney(order.total)}</td>
                    <td className="px-3 py-2.5 text-[10px] text-muted-foreground">{formatDate(order.createdAt)}</td>
                  </tr>
                ))}
              </DashTable>
            )}
          </DashPanel>

          <DashPanel title={tr("طلبات التوريد المرتبطة", "Linked supply orders")} subtitle={tr("نفس نموذج طلب الشراء المستخدم في بوابة الصيدلي وبوابة المخزن.", "The same purchase-order model used by the pharmacist and warehouse portals.")}>
            {orders.supply.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات توريد مرتبطة.", "No linked supply orders.")}</p>
            ) : (
              <DashTable headers={[tr("الطلب", "Order"), tr("المخزن", "Warehouse"), tr("الحالة", "Status"), tr("القيمة", "Value"), tr("التاريخ", "Date")]} minWidth={680}>
                {orders.supply.slice(0, 8).map((order) => (
                  <tr key={order.id}>
                    <td className="px-3 py-2.5 font-bold text-navy">{order.orderNumber}</td>
                    <td className="px-3 py-2.5 text-[11px]">{order.warehouse?.name}</td>
                    <td className="px-3 py-2.5"><DashStatus status={order.status} label={order.statusLabel} /></td>
                    <td className="px-3 py-2.5">{formatMoney(order.total)}</td>
                    <td className="px-3 py-2.5 text-[10px] text-muted-foreground">{formatDate(order.createdAt)}</td>
                  </tr>
                ))}
              </DashTable>
            )}
          </DashPanel>

          {data.activity.length > 0 && (
            <DashPanel title={tr("نشاط مرتبط", "Related activity")}>
              <ul className="divide-y">
                {data.activity.map((entry) => (
                  <li key={entry.id} className="flex items-start justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="text-xs font-bold text-navy">{ACTION_LABEL[entry.action] ?? entry.actionLabel}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{entry.detail}</p>
                    </div>
                    <span className="shrink-0 text-[10px] text-muted-foreground">{formatDate(entry.at)}</span>
                  </li>
                ))}
              </ul>
            </DashPanel>
          )}
        </div>

        <aside className="min-w-0 space-y-5">
          <DashPanel title={tr("إدارة الحالة", "Status management")}>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-navy">{tr("الحالة الحالية", "Current status")}</span>
                <EntityStatus status={user.status} />
              </div>
              <StatusChangeForm
                current={user.status}
                options={["active", "pending", "suspended"]}
                onChange={changeStatus}
                busy={busy}
                disabled={Boolean(disabledReason)}
                disabledReason={disabledReason}
              />
              <p className="text-[10px] leading-5 text-muted-foreground">
                {tr(
                  "تغيير الحالة هنا يسجل حركة في سجل النشاط. لا يغيّر صلاحيات الجلسة الحالية ولا يحذف أي بيانات.",
                  "Changing status records an activity entry. It does not change the current session's permissions or delete any data.",
                )}
              </p>
            </div>
          </DashPanel>

          <DashPanel title={tr("حدود هذا العرض", "Demo limits")}>
            <div className="space-y-3 p-4 text-[11px] leading-5 text-muted-foreground">
              <p className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-warning" />{tr("تعديل الأدوار غير منفذ في هذه النسخة؛ الصلاحية users.roles محفوظة لمدير المنصة الأعلى في نموذج الصلاحيات.", "Role editing is not implemented; users.roles is reserved for Super Admin in the permission model.")}</p>
              <p className="flex items-start gap-2"><ClipboardList className="mt-0.5 size-4 shrink-0" />{tr("طلبات المرضى تُعرض من مستودعها المستقل.", "Patient orders are read from their own repository.")}</p>
              <p className="flex items-start gap-2"><PackageCheck className="mt-0.5 size-4 shrink-0" />{tr("طلبات التوريد تُعرض من مستودع طلبات الصيدلي.", "Supply orders are read from the pharmacist purchase repository.")}</p>
            </div>
          </DashPanel>

          <DashNotice tone="warning">
            {tr("بيانات العرض وهمية بالكامل. لا توجد عناوين أو أرقام أو ملفات حقيقية.", "All demo data is fictional. No real addresses, numbers, or records are used.")}
          </DashNotice>
        </aside>
      </div>
    </>
  );
}
