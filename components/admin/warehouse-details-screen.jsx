"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Boxes, PackageCheck, ShieldCheck, Tag, Users } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashButton,
  DashEmpty,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashStatus,
  DashTable,
} from "@/components/dashboard/ui";
import { ACTION_LABEL, EntityStatus, ROLE_LABEL, StatusChangeForm } from "./shared";

export function AdminWarehouseDetailsScreen() {
  const { id } = useParams();
  const { service } = useAdmin();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getWarehouse(id), `admin-warehouse-${id}`);
  const [busy, setBusy] = useState(false);

  async function changeStatus(status) {
    setBusy(true);
    try {
      await service.updateWarehouseStatus(data.warehouse.id, status);
      toast.success(tr("حُدّثت حالة المخزن التجريبي.", "Demo warehouse status updated."));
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
        <DashPageHead title={tr("تفاصيل المخزن", "Warehouse details")} />
        <DashPanel><DashRowsSkeleton rows={7} /></DashPanel>
      </>
    );
  }

  if (error || !data) {
    return (
      <DashEmpty
        title={tr("المخزن غير موجود", "Warehouse not found")}
        body={error ?? tr("ربما المعرّف غير صحيح.", "The id may be invalid.")}
        action={<DashButton as="link" href="/admin/warehouses">{tr("كل المخازن", "All warehouses")}</DashButton>}
      />
    );
  }

  const warehouse = data.warehouse;

  return (
    <>
      <DashPageHead
        title={warehouse.nameAr}
        subtitle={`${warehouse.name} · ${warehouse.area}`}
        breadcrumbs={[
          { label: tr("الإدارة", "Admin") },
          { label: tr("المخازن", "Warehouses"), href: "/admin/warehouses" },
          { label: tr("التفاصيل", "Details") },
        ]}
        action={<Link href="/admin/warehouses" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> {tr("رجوع", "Back")}</Link>}
      />

      <div className="grid min-w-0 gap-5 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="border bg-card p-4"><p className="text-[10px] text-muted-foreground">{tr("طلبات التوريد", "Supply orders")}</p><p className="tabular mt-1 text-xl font-bold text-navy">{data.stats.supplyOrders}</p><p className="text-[10px] text-muted-foreground">{formatMoney(data.stats.value)}</p></div>
            <div className="border bg-card p-4"><p className="text-[10px] text-muted-foreground">{tr("عروض التوريد", "Supply offers")}</p><p className="tabular mt-1 text-xl font-bold text-navy">{data.offers}</p></div>
            <div className="border bg-card p-4"><p className="text-[10px] text-muted-foreground">{tr("الحسابات", "Accounts")}</p><p className="tabular mt-1 text-xl font-bold text-navy">{data.users.length}</p></div>
          </div>

          <DashPanel title={tr("بيانات المخزن", "Warehouse details")}>
            <dl className="grid text-xs sm:grid-cols-2">
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("المعرّف", "ID")}</dt><dd className="mt-0.5 font-brand text-[11px] text-navy">{warehouse.id}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("الترخيص", "Licence")}</dt><dd className="mt-0.5 font-brand text-[11px] text-navy">{warehouse.licenseNumber}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("المسؤول", "Owner")}</dt><dd className="mt-0.5 font-semibold text-navy">{warehouse.ownerName}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("مدير المخزن", "Manager")}</dt><dd className="mt-0.5 text-navy">{warehouse.managerName || "—"}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("الهاتف", "Phone")}</dt><dd className="mt-0.5 font-brand text-[11px]" dir="ltr">{warehouse.phone}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("البريد", "Email")}</dt><dd className="mt-0.5 text-[11px]" dir="ltr">{warehouse.email}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("العنوان", "Address")}</dt><dd className="mt-0.5 text-navy">{warehouse.address}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("ساعات العمل", "Hours")}</dt><dd className="mt-0.5 text-navy">{warehouse.workingHours}</dd></div>
            </dl>
          </DashPanel>

          <DashPanel title={tr("الحسابات المرتبطة", "Linked accounts")}>
            {data.users.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد حسابات مرتبطة.", "No linked accounts.")}</p>
            ) : (
              <ul className="divide-y">
                {data.users.map((user) => (
                  <li key={user.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <span className="grid size-7 place-items-center rounded-full bg-muted text-muted-foreground"><Users className="size-3.5" /></span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/users/${user.id}`} className="text-xs font-bold text-navy hover:text-brand-blue">{user.name}</Link>
                      <p className="text-[10px] text-muted-foreground" dir="ltr">{user.email}</p>
                    </div>
                    <span className="text-[10px] text-muted-foreground">{ROLE_LABEL[user.role]}</span>
                    <EntityStatus status={user.status} />
                  </li>
                ))}
              </ul>
            )}
          </DashPanel>

          <DashPanel title={tr("طلبات التوريد المرتبطة", "Linked supply orders")} subtitle={tr("نفس طلبات الشراء التي يراها الصيدلي والمخزن — قراءة فقط.", "The same purchase orders the pharmacist and warehouse see — read-only.")}>
            {data.orders.supply.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات توريد لهذا المخزن.", "No supply orders for this warehouse.")}</p>
            ) : (
              <DashTable headers={[tr("الطلب", "Order"), tr("الصيدلية", "Pharmacy"), tr("الحالة", "Status"), tr("القيمة", "Value"), tr("التاريخ", "Date")]} minWidth={700}>
                {data.orders.supply.slice(0, 12).map((order) => (
                  <tr key={order.id}>
                    <td className="px-3 py-2.5 font-bold text-navy">{order.orderNumber}</td>
                    <td className="px-3 py-2.5 text-[11px]">{order.pharmacy?.name}</td>
                    <td className="px-3 py-2.5"><DashStatus status={order.status} label={order.statusLabel} /></td>
                    <td className="px-3 py-2.5">{formatMoney(order.total)}</td>
                    <td className="px-3 py-2.5 text-[10px] text-muted-foreground">{formatDate(order.createdAt)}</td>
                  </tr>
                ))}
              </DashTable>
            )}
          </DashPanel>

          {data.activity.length > 0 && (
            <DashPanel title={tr("نشاط المخزن", "Warehouse activity")}>
              <ul className="divide-y">
                {data.activity.map((entry) => (
                  <li key={entry.id} className="flex items-start justify-between gap-3 px-4 py-3">
                    <div><p className="text-xs font-bold text-navy">{ACTION_LABEL[entry.action] ?? entry.actionLabel}</p><p className="mt-0.5 text-[11px] text-muted-foreground">{entry.detail}</p></div>
                    <span className="shrink-0 text-[10px] text-muted-foreground">{formatDate(entry.at)}</span>
                  </li>
                ))}
              </ul>
            </DashPanel>
          )}
        </div>

        <aside className="min-w-0 space-y-5">
          <DashPanel title={tr("اعتماد المخزن", "Warehouse approval")}>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-navy">{tr("الحالة الحالية", "Current status")}</span><EntityStatus status={warehouse.status} /></div>
              <StatusChangeForm current={warehouse.status} options={["active", "pending", "suspended"]} onChange={changeStatus} busy={busy} />
              <p className="text-[10px] leading-5 text-muted-foreground">{tr("الحالة بيانات إدارية ولا توقف جلسة المخزن أو قراراته في هذه النسخة.", "Status is administrative demo data and does not end the warehouse session or block decisions.")}</p>
            </div>
          </DashPanel>

          <DashPanel title={tr("حدود المراقبة", "Monitoring limits")}>
            <div className="space-y-3 p-4 text-[11px] leading-5 text-muted-foreground">
              <p className="flex items-start gap-2"><Boxes className="mt-0.5 size-4 shrink-0" />{tr("المخزون محجوز ومُستهلك في بوابة المخزن فقط.", "Stock is reserved and consumed only by the warehouse portal.")}</p>
              <p className="flex items-start gap-2"><Tag className="mt-0.5 size-4 shrink-0" />{tr("العروض تُدار من بوابة المخزن.", "Offers are managed from the warehouse portal.")}</p>
              <p className="flex items-start gap-2"><PackageCheck className="mt-0.5 size-4 shrink-0" />{tr("قرارات القبول والتجهيز والرفض مملوكة للمخزن.", "Acceptance, preparation, and rejection decisions belong to the warehouse.")}</p>
              <p className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0" />{tr("لا تكتب بوابة الإدارة أي طلب أو حركة مخزون.", "The admin portal writes no orders or stock movements.")}</p>
            </div>
          </DashPanel>

          <DashNotice tone="warning">{tr("البيانات وهمية. لا حذف ولا تغيير مالك.", "Demo data. No deletion or ownership changes.")}</DashNotice>
        </aside>
      </div>
    </>
  );
}
