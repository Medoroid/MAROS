"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, Bell, CheckCheck, ClipboardList, PackageX, Search, Store, Users, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/pharmacist/utils/pricing";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashButton,
  DashEmpty,
  DashField,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
  SearchInput,
} from "@/components/dashboard/ui";

const TYPE_META = {
  user_pending: { icon: Users, tone: "bg-soft-warning text-warning", labelAr: "حساب معلّق", labelEn: "Pending account" },
  pharmacy_pending: { icon: Store, tone: "bg-soft-blue text-brand-blue", labelAr: "اعتماد صيدلية", labelEn: "Pharmacy approval" },
  warehouse_pending: { icon: Warehouse, tone: "bg-soft-blue text-brand-blue", labelAr: "اعتماد مخزن", labelEn: "Warehouse approval" },
  stock: { icon: PackageX, tone: "bg-soft-error text-destructive", labelAr: "مخزون", labelEn: "Stock" },
  orders: { icon: ClipboardList, tone: "bg-soft-teal text-accent-foreground", labelAr: "طلبات", labelEn: "Orders" },
  activity: { icon: Activity, tone: "bg-muted text-muted-foreground", labelAr: "نشاط", labelEn: "Activity" },
  system: { icon: Bell, tone: "bg-soft-blue text-brand-blue", labelAr: "نظام", labelEn: "System" },
};

export function AdminNotificationsScreen() {
  const { service, markRead, markAllRead } = useAdmin();
  const { tr } = useDashboardLocale();
  const [type, setType] = useState("");
  const [unread, setUnread] = useState("");
  const [q, setQ] = useState("");
  const [busyAll, setBusyAll] = useState(false);
  const { data, loading, error, reload } = useAsyncData(
    () => service.getNotifications({ type, unread, q }),
    `admin-notifications-${type}-${unread}-${q}`,
  );

  async function readOne(notification) {
    try {
      await markRead(notification.id);
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر تعليم الإشعار كمقروء.", "Notification could not be marked as read."));
    }
  }

  async function readAll() {
    setBusyAll(true);
    try {
      await markAllRead();
      reload();
      toast.success(tr("تم تعليم كل إشعارات الإدارة كمقروءة.", "All admin notifications marked as read."));
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر تعليم الإشعارات كمقروءة.", "Notifications could not be marked as read."));
    } finally {
      setBusyAll(false);
    }
  }

  return (
    <>
      <DashPageHead
        title={tr("الإشعارات", "Notifications")}
        subtitle={tr(
          "تنبيهات مشتقة من حسابات وصيدليات ومخازن وعروض المنصة. لا يوجد إرسال بريد أو SMS أو WhatsApp.",
          "Alerts derived from platform accounts, pharmacies, warehouses, and offers. No email, SMS, or WhatsApp is sent.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("الإشعارات", "Notifications") }]}
        action={
          <DashButton type="button" variant="outline" size="sm" onClick={readAll} disabled={busyAll || !data?.unread}>
            {busyAll ? tr("جارٍ التنفيذ…", "Working…") : <><CheckCheck className="size-3.5" /> {tr("تعليم الكل كمقروء", "Mark all read")}</>}
          </DashButton>
        }
      />

      {data && (
        <div className="mb-4 flex flex-wrap gap-2">
          {[
            ["", tr("الكل", "All"), data.counts.all],
            ["user_pending", tr("حسابات", "Accounts"), data.counts.user_pending],
            ["pharmacy_pending", tr("صيدليات", "Pharmacies"), data.counts.pharmacy_pending],
            ["warehouse_pending", tr("مخازن", "Warehouses"), data.counts.warehouse_pending],
            ["stock", tr("مخزون", "Stock"), data.counts.stock],
            ["orders", tr("طلبات", "Orders"), data.counts.orders],
            ["activity", tr("نشاط", "Activity"), data.counts.activity],
          ].map(([key, label, count]) => (
            <button
              key={key || "all"}
              type="button"
              onClick={() => setType(key)}
              aria-pressed={type === key}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${type === key ? "border-navy bg-navy text-white" : "bg-card text-muted-foreground hover:bg-muted"}`}
            >
              {label} <span className="tabular">{count ?? 0}</span>
            </button>
          ))}
        </div>
      )}

      <DashPanel className="mb-4" title={tr("بحث وفلترة", "Search & filters")}>
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashField label={tr("بحث", "Search")} className="sm:col-span-2">
            <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("في عنوان الإشعار أو نصه", "In notification title or body")} />
          </DashField>
          <DashField label={tr("النوع", "Type")}>
            <DashSelect value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">{tr("كل الأنواع", "All types")}</option>
              {Object.entries(TYPE_META).map(([key, meta]) => (
                <option key={key} value={key}>{tr(meta.labelAr, meta.labelEn)}</option>
              ))}
            </DashSelect>
          </DashField>
          <DashField label={tr("القراءة", "Read state")}>
            <DashSelect value={unread} onChange={(e) => setUnread(e.target.value)}>
              <option value="">{tr("الكل", "All")}</option>
              <option value="true">{tr("غير المقروءة فقط", "Unread only")}</option>
            </DashSelect>
          </DashField>
        </div>
      </DashPanel>

      {error && (
        <DashEmpty
          title={tr("تعذّر تحميل الإشعارات", "Notifications could not be loaded")}
          body={error}
          action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
        />
      )}

      {!error && (
        <DashPanel
          title={tr("مركز إشعارات الإدارة", "Admin notification center")}
          subtitle={data ? tr(`${data.unread} غير مقروء من ${data.total}`, `${data.unread} unread of ${data.total}`) : undefined}
        >
          {loading ? (
            <DashRowsSkeleton rows={7} />
          ) : !data?.items?.length ? (
            <DashEmpty
              className="border-0"
              title={q || type || unread ? tr("لا توجد إشعارات مطابقة", "No matching notifications") : tr("لا توجد إشعارات", "No notifications")}
              body={q || type || unread ? tr("غيّر الفلتر لعرض الكل.", "Change the filter to see all.") : tr("ستظهر هنا التنبيهات المشتقة من بيانات المنصة.", "Derived platform alerts will appear here.")}
              action={q || type || unread ? <DashButton type="button" variant="outline" onClick={() => { setQ(""); setType(""); setUnread(""); }}>{tr("مسح الفلاتر", "Clear filters")}</DashButton> : undefined}
            />
          ) : (
            <ul className="divide-y">
              {data.items.map((notification) => {
                const meta = TYPE_META[notification.type] ?? TYPE_META.system;
                const Icon = meta.icon;
                return (
                  <li key={notification.id} className={`flex flex-wrap items-start gap-3 px-4 py-4 ${notification.read ? "" : "bg-soft-blue/20"}`}>
                    <span className={`grid size-9 shrink-0 place-items-center rounded ${meta.tone}`}><Icon className="size-4" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-bold text-navy">{notification.title}</p>
                        <span className="text-[10px] text-muted-foreground">{tr(meta.labelAr, meta.labelEn)}</span>
                        {!notification.read && <span className="rounded-full bg-teal px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground">{tr("جديد", "New")}</span>}
                      </div>
                      <p className="mt-1 text-[11px] leading-6 text-muted-foreground">{notification.body}</p>
                      <p className="mt-1 text-[10px] text-muted-foreground">{formatDate(notification.createdAt)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {notification.href && (
                        <Link href={notification.href} className="rounded border px-2 py-1 text-[11px] font-bold text-brand-blue hover:bg-muted">
                          {tr("فتح", "Open")}
                        </Link>
                      )}
                      {!notification.read && (
                        <button type="button" onClick={() => readOne(notification)} className="rounded border px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:bg-muted">
                          {tr("تعليم كمقروء", "Mark read")}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </DashPanel>
      )}

      <p className="mt-4 flex items-start gap-2 text-[10px] text-muted-foreground">
        <Search className="mt-0.5 size-3.5 shrink-0" />
        {tr(
          "الإشعارات محلية بالكامل ومشتقة من بيانات العرض. تعليمها كمقروءة لا يغيّر أي حالة تشغيلية.",
          "Notifications are entirely local and derived from demo data. Marking one as read never changes operational state.",
        )}
      </p>
    </>
  );
}
