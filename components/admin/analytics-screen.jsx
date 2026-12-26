"use client";

import { useState } from "react";
import { Users, ShoppingCart, Wallet, Store, Building2, Activity, Download } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import { PERMISSIONS } from "@/lib/admin/permissions";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashMetric,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashTable,
} from "@/components/dashboard/ui";

function exportCsv(filename, headers, rows) {
  const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(","), ...rows.map((row) => row.map(escape).join(","))];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  toast.success(`تم تصدير ${filename}`);
}

export function AdminAnalyticsScreen() {
  const { service, can } = useAdmin();
  const { tr } = useDashboardLocale();
  const [selectedMonth, setSelectedMonth] = useState(null);
  const canView = can(PERMISSIONS.ANALYTICS_VIEW);

  const { data, loading, error, reload } = useAsyncData(() => service.getAnalytics(), "admin-analytics");

  if (loading) {
    return (
      <>
        <DashPageHead title={tr("التحليلات والإحصائيات", "Analytics & statistics")} subtitle={tr("جارٍ تجميع البيانات الإحصائية…", "Aggregating analytics data…")} />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded bg-muted" />)}
        </div>
        <DashPanel className="mt-5"><DashRowsSkeleton rows={6} /></DashPanel>
      </>
    );
  }

  if (error) {
    return (
      <DashEmpty
        title={tr("تعذّر تحميل التحليلات", "Analytics could not be loaded")}
        body={error}
        action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
      />
    );
  }

  if (!canView) {
    return (
      <div className="mb-4 flex items-center gap-2 border border-warning/30 bg-soft-warning px-3 py-2 text-xs font-semibold text-warning">
        <Activity className="size-4" />
        {tr("هذا الدور لا يملك صلاحية عرض التحليلات.", "This role lacks analytics.view.")}
      </div>
    );
  }

  const m = data;
  const metrics = m.metrics;
  const months = m.charts.months;
  const ordersByMonth = m.charts.ordersByMonth;

  return (
    <>
      <DashPageHead
        title={tr("التحليلات والإحصائيات", "Analytics & statistics")}
        subtitle={tr(
          "إحصائيات المنصة التجريبية: الطلبات، المبيعات، المستخدمون، والصيدليات والمخازن حسب الحالة والدور.",
          "Demo platform analytics: orders, sales, users, pharmacies and warehouses by status and role.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("التحليلات", "Analytics") }]}
        action={<DashButton type="button" variant="outline" size="sm" onClick={reload}><Download className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DashMetric
          label={tr("إجمالي الطلبات", "Total orders")}
          value={metrics.totalOrders}
          hint={tr("طلبات المرضى والتوريد", "Patient and supply orders")}
          icon={Activity}
        />
        <DashMetric
          label={tr("إجمالي المبيعات", "Total sales")}
          value={`${metrics.totalSales.toLocaleString("ar-EG")} ج.م`}
          hint={tr("قيمة الطلبات الإجمالية", "Total order value")}
          icon={Wallet}
        />
        <DashMetric
          label={tr("المستخدمون النشطون", "Active users")}
          value={metrics.activeUsers}
          hint={tr("الحسابات ذات الحالة نشط", "Accounts with active status")}
          icon={Users}
        />
        <DashMetric
          label={tr("الصيدليات المعتمدة", "Approved pharmacies")}
          value={metrics.approvedPharmacies}
          hint={tr(`في انتظار الاعتماد: ${metrics.pendingPharmacies}`, `Pending approval: ${metrics.pendingPharmacies}`)}
          icon={Store}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4 min-w-0">
        <DashPanel title={tr("الطلبات حسب الشهر (آخر 6 أشهر)", "Orders by month (last 6 months)")} subtitle={tr("طلبات المرضى والتوريد شهرياً.", "Patient and supply orders per month.")}>
          <DashTable headers={[tr("الشهر", "Month"), tr("طلبات المرضى", "Patient orders"), tr("طلبات التوريد", "Supply orders"), ""]} minWidth={420}>
            {ordersByMonth.map((row) => (
              <tr key={row.month} className="hover:bg-muted/30">
                <td className="px-3 py-2 text-[11px]">{row.month}</td>
                <td className="px-3 py-2 tabular text-navy">{row.patient}</td>
                <td className="px-3 py-2 tabular text-navy">{row.supply}</td>
                <td className="px-3 py-2 text-right">
                  <DashButton type="button" variant="outline" size="sm" onClick={() => setSelectedMonth(row.month)}>
                    <Download className="size-3" /> {tr("تصدير CSV", "Export CSV")}
                  </DashButton>
                </td>
              </tr>
            ))}
          </DashTable>
        </DashPanel>

        <DashPanel title={tr("أفضل 10 صيدليات", "Top 10 pharmacies")} subtitle={tr("الصيدليات الأكثر نشاطاً حسب عدد المستخدمين المرتبطين.", "Most active pharmacies by linked users.")}>
          <DashTable headers={[tr("الصيدلية", "Pharmacy"), tr("المستخدمون", "Users"), tr("الحالة", "Status"), ""]} minWidth={420}>
            {m.tables.topPharmacies.map((row) => (
              <tr key={row.name} className="hover:bg-muted/30">
                <td className="px-3 py-2 text-[11px]">{row.name}</td>
                <td className="px-3 py-2 tabular text-navy">{row.orders}</td>
                <td className="px-3 py-2">
                  <DashBadge tone={statusTone(row.status)}>{row.status}</DashBadge>
                </td>
                <td className="px-3 py-2 text-right">
                  <DashButton type="button" variant="outline" size="sm" onClick={() => exportCsv(`top-pharmacies-${row.name}.csv`, ["الصيدلية", "المستخدمون", "الحالة"], [[row.name, row.orders, row.status]])}>
                    <Download className="size-3" />
                  </DashButton>
                </td>
              </tr>
            ))}
          </DashTable>
        </DashPanel>

        <DashPanel title={tr("أفضل 10 مخازن", "Top 10 warehouses")} subtitle={tr("المخازن الأكثر توريداً حسب عدد الطلبات.", "Top warehouses by supply order count.")}>
          <DashTable headers={[tr("المخزن", "Warehouse"), tr("الطلبات", "Orders"), tr("الحالة", "Status"), ""]} minWidth={420}>
            {m.tables.topWarehouses.map((row) => (
              <tr key={row.name} className="hover:bg-muted/30">
                <td className="px-3 py-2 text-[11px]">{row.name}</td>
                <td className="px-3 py-2 tabular text-navy">{row.orders}</td>
                <td className="px-3 py-2">
                  <DashBadge tone={statusTone(row.status)}>{row.status}</DashBadge>
                </td>
                <td className="px-3 py-2 text-right">
                  <DashButton type="button" variant="outline" size="sm" onClick={() => exportCsv(`top-warehouses-${row.name}.csv`, ["المخزن", "الطلبات", "الحالة"], [[row.name, row.orders, row.status]])}>
                    <Download className="size-3" />
                  </DashButton>
                </td>
              </tr>
            ))}
          </DashTable>
        </DashPanel>

        <DashPanel title={tr("المستخدمون حسب الدور", "Users by role")} subtitle={tr("توزيع الحسابات التجريبية على الأدوار.", "Distribution of demo accounts by role.")}>
          <DashTable headers={[tr("الدور", "Role"), tr("العدد", "Count"), ""]} minWidth={340}>
            {m.tables.usersByRole.map((row) => (
              <tr key={row.role} className="hover:bg-muted/30">
                <td className="px-3 py-2 text-[11px]">{row.role}</td>
                <td className="px-3 py-2 tabular text-navy">{row.count}</td>
                <td className="px-3 py-2 text-right">
                  <DashButton type="button" variant="outline" size="sm" onClick={() => exportCsv(`users-by-role-${row.role}.csv`, ["الدور", "العدد"], [[row.role, row.count]])}>
                    <Download className="size-3" />
                  </DashButton>
                </td>
              </tr>
            ))}
          </DashTable>
        </DashPanel>
      </div>

      {selectedMonth && (
        <div className="mt-4 flex items-center gap-2">
          <DashButton type="button" variant="outline" onClick={() => setSelectedMonth(null)}>{tr("إغلاق التفاصيل", "Close details")}</DashButton>
          <span className="text-[11px] text-muted-foreground">{tr(`تم تحديد شهر ${selectedMonth} للتصدير.`, `Month ${selectedMonth} selected for export.`)}</span>
        </div>
      )}
    </>
  );
}

function statusTone(status) {
  switch (status) {
    case "active": return "teal";
    case "pending": return "warning";
    case "rejected": return "error";
    case "suspended": return "error";
    default: return "muted";
  }
}

