"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  ClipboardList,
  Layers,
  PackageCheck,
  Pill,
  ShieldCheck,
  Store,
  Users,
  Warehouse,
} from "lucide-react";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import { ADMIN_ROLE_LABEL } from "@/lib/admin/permissions";
import {
  DashButton,
  DashEmpty,
  DashMetric,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashStatus,
  DashTable,
} from "@/components/dashboard/ui";
import { BarChart, DonutChart, GroupedBarChart, StatusBars } from "@/components/dashboard/charts";
import { ACTION_LABEL } from "./shared";

function monthLabel(key, lang) {
  try {
    return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "ar-EG", { month: "short" }).format(
      new Date(`${key}-01T00:00:00Z`),
    );
  } catch {
    return key;
  }
}

export function AdminDashboardScreen() {
  const { service, session } = useAdmin();
  const { tr, lang } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getDashboard(), "admin-dashboard");

  if (loading) {
    return (
      <>
        <DashPageHead title={tr("لوحة المنصة", "Platform dashboard")} subtitle={tr("جارٍ تجميع المؤشرات من البيانات الفعلية…", "Aggregating metrics from real demo data…")} />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded bg-muted" />)}
        </div>
        <DashPanel className="mt-5"><DashRowsSkeleton rows={6} /></DashPanel>
      </>
    );
  }

  if (error || !data) {
    return (
      <DashEmpty
        title={tr("تعذّر تحميل لوحة المنصة", "Dashboard could not be loaded")}
        body={error ?? tr("أعد المحاولة أو سجّل الدخول من جديد.", "Retry or sign in again.")}
        action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
      />
    );
  }

  const m = data.metrics;
  const charts = data.charts;
  const orderMonths = charts.ordersByMonth.map((row) => ({ ...row, label: monthLabel(row.month, lang) }));
  const userMonths = charts.userRegistrations.map((row) => ({ ...row, label: monthLabel(row.month, lang) }));
  const roleColors = ["var(--color-brand-blue)", "var(--color-teal)", "var(--color-warning)", "var(--color-navy)"];

  return (
    <>
      <DashPageHead
        title={tr("لوحة المنصة", "Platform dashboard")}
        subtitle={tr(
          "نظرة تشغيلية واحدة على المستخدمين والصيدليات والمخازن والكتالوج، مع فصل واضح بين طلبات المرضى وطلبات التوريد.",
          "A single operational view of users, pharmacies, warehouses, and catalogue — with patient orders and supply orders kept clearly separate.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("لوحة المنصة", "Dashboard") }]}
        action={
          <span className="inline-flex items-center gap-2 rounded border border-teal/40 bg-teal/10 px-3 py-1.5 text-[11px] font-bold text-teal">
            <ShieldCheck className="size-3.5" /> {ADMIN_ROLE_LABEL[session?.adminRole] ?? tr("مدير", "Admin")}
          </span>
        }
      />

      {data.settingsNotice && (
        <DashNotice tone="blue" className="mb-4">
          <Building2 className="mt-0.5 size-4 shrink-0" />
          {data.settingsNotice}
        </DashNotice>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DashMetric
          label={tr("إجمالي المستخدمين", "Total users")}
          value={formatCount(m.totalUsers)}
          hint={tr(`${formatCount(m.activeUsers)} نشط · ${formatCount(m.pendingUsers)} قيد الانتظار`, `${formatCount(m.activeUsers)} active · ${formatCount(m.pendingUsers)} pending`)}
          icon={Users}
          tone="blue"
          href="/admin/users"
        />
        <DashMetric
          label={tr("الصيدليات والمخازن", "Pharmacies & warehouses")}
          value={`${formatCount(m.totalPharmacies)} / ${formatCount(m.totalWarehouses)}`}
          hint={tr(`${formatCount(m.activePharmacies)} صيدلية نشطة · ${formatCount(m.activeWarehouses)} مخزن نشط`, `${formatCount(m.activePharmacies)} active pharmacies · ${formatCount(m.activeWarehouses)} active warehouses`)}
          icon={Store}
          tone="teal"
          href="/admin/pharmacies"
        />
        <DashMetric
          label={tr("طلبات المرضى", "Patient orders")}
          value={formatCount(m.totalPatientOrders)}
          hint={tr(`${formatCount(m.pendingPatientOrders)} بانتظار القرار · قيمة ${formatMoney(m.patientOrderValue)}`, `${formatCount(m.pendingPatientOrders)} awaiting decision · ${formatMoney(m.patientOrderValue)} value`)}
          icon={ClipboardList}
          tone="navy"
          href="/admin/orders?tab=patient"
        />
        <DashMetric
          label={tr("طلبات التوريد", "Supply orders")}
          value={formatCount(m.totalSupplyOrders)}
          hint={tr(`${formatCount(m.pendingSupplyOrders)} بانتظار المخزن · قيمة ${formatMoney(m.supplyOrderValue)}`, `${formatCount(m.pendingSupplyOrders)} pending warehouse · ${formatMoney(m.supplyOrderValue)} value`)}
          icon={PackageCheck}
          tone="warning"
          href="/admin/orders?tab=supply"
        />
        <DashMetric
          label={tr("كتالوج الأدوية", "Medicine catalogue")}
          value={formatCount(m.totalMedicines)}
          hint={tr(`${formatCount(m.duplicateMedicines)} تحتاج مراجعة تكرار`, `${formatCount(m.duplicateMedicines)} need duplicate review`)}
          icon={Pill}
          tone="blue"
          href="/admin/medicines"
        />
        <DashMetric
          label={tr("أدوية غير متوفرة", "Out-of-stock medicines")}
          value={formatCount(m.unavailableMedicines)}
          hint={tr(`${formatCount(m.lowStockOffers)} عرض مخزون منخفض`, `${formatCount(m.lowStockOffers)} low-stock offers`)}
          icon={AlertTriangle}
          tone="error"
          href="/admin/medicines"
        />
        <DashMetric
          label={tr("الطلبات المكتملة", "Completed orders")}
          value={formatCount(m.completedPatientOrders + m.completedSupplyOrders)}
          hint={tr(`${formatCount(m.completedPatientOrders)} مريض · ${formatCount(m.completedSupplyOrders)} توريد`, `${formatCount(m.completedPatientOrders)} patient · ${formatCount(m.completedSupplyOrders)} supply`)}
          icon={PackageCheck}
          tone="teal"
        />
        <DashMetric
          label={tr("التصنيفات النشطة", "Active categories")}
          value={`${formatCount(m.activeCategories)} / ${formatCount(m.totalCategories)}`}
          hint={tr("إدارة مركزية لبيانات العرض", "Central demo-data management")}
          icon={Layers}
          tone="navy"
          href="/admin/categories"
        />
      </div>

      <section className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label={tr("تنبيهات تحتاج إجراء", "Actionable alerts")}>
        {data.alerts.map((alert) => (
          <Link
            key={alert.key}
            href={alert.href}
            className="flex items-center justify-between gap-3 border bg-card px-4 py-3 transition-colors hover:border-brand-blue/50"
          >
            <span className="text-xs font-semibold text-navy">{alert.label}</span>
            <span className={`tabular grid min-w-7 place-items-center rounded px-1.5 py-0.5 text-xs font-bold ${alert.value > 0 ? "bg-soft-warning text-warning" : "bg-muted text-muted-foreground"}`}>
              {formatCount(alert.value)}
            </span>
          </Link>
        ))}
      </section>

      <div className="mt-5 grid min-w-0 gap-5 xl:grid-cols-2">
        <DashPanel title={tr("الطلبات شهريًا", "Orders by month")} subtitle={tr("طلبات المرضى وطلبات التوريد منفصلتان في نفس المقياس الزمني.", "Patient and supply orders shown separately on the same timeline.")}>
          <GroupedBarChart
            data={orderMonths}
            series={[
              { key: "patient", label: tr("طلبات المرضى", "Patient orders"), tone: "bg-brand-blue" },
              { key: "supply", label: tr("طلبات التوريد", "Supply orders"), tone: "bg-teal" },
            ]}
            emptyLabel={tr("لا توجد طلبات في الفترة المعروضة.", "No orders in this period.")}
          />
        </DashPanel>

        <DashPanel title={tr("تسجيلات المستخدمين", "User registrations")} subtitle={tr("آخر ستة أشهر من بيانات الحسابات التجريبية.", "Last six months of demo account data.")}>
          <BarChart
            data={userMonths}
            tone="bg-navy"
            emptyLabel={tr("لا توجد تسجيلات.", "No registrations.")}
          />
        </DashPanel>

        <DashPanel title={tr("حالات طلبات التوريد", "Supply order states")} subtitle={tr("من نموذج طلب الشراء الحالي، دون تغيير من بوابة الإدارة.", "From the existing purchase-order model, never mutated by admin.")}>
          <StatusBars data={charts.supplyStatus.map((row) => ({ ...row, tone: "bg-teal" }))} emptyLabel={tr("لا توجد طلبات توريد.", "No supply orders.")} />
        </DashPanel>

        <DashPanel title={tr("حالات طلبات المرضى", "Patient order states")} subtitle={tr("حالات مسار المريض المعتمدة كما هي.", "The existing patient status lifecycle, unchanged.")}>
          <StatusBars data={charts.patientStatus.map((row) => ({ ...row, tone: "bg-brand-blue" }))} emptyLabel={tr("لا توجد طلبات مرضى.", "No patient orders.")} />
        </DashPanel>

        <DashPanel title={tr("توزيع الأدوار", "Role distribution")} subtitle={tr("الحسابات التجريبية حسب الدور.", "Demo accounts by role.")}>
          <DonutChart
            segments={charts.roles.map((row, i) => ({ ...row, color: roleColors[i % roleColors.length] }))}
            centerLabel={tr("حساب", "accounts")}
          />
        </DashPanel>

        <DashPanel title={tr("أعلى المخازن بقيمة الطلبات", "Warehouses by order value")} subtitle={tr("القيمة الإجمالية المحفوظة في طلبات التوريد.", "Total snapshotted supply-order value.")}>
          <BarChart
            data={charts.topWarehouses.map((row) => ({ label: row.name, value: row.value }))}
            tone="bg-warning"
            valueFormatter={(v) => formatMoney(v)}
            emptyLabel={tr("لا توجد طلبات توريد.", "No supply orders.")}
          />
        </DashPanel>
      </div>

      <div className="mt-5 grid min-w-0 gap-5 xl:grid-cols-2">
        <DashPanel
          title={tr("أحدث طلبات التوريد", "Latest supply orders")}
          subtitle={tr("مراقبة للقراءة فقط", "Read-only monitoring")}
          action={<Link href="/admin/orders?tab=supply" className="text-[11px] font-bold text-brand-blue">{tr("كل الطلبات", "All orders")}</Link>}
        >
          {data.latestSupplyOrders.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات توريد.", "No supply orders.")}</p>
          ) : (
            <DashTable headers={[tr("الطلب", "Order"), tr("المخزن", "Warehouse"), tr("الحالة", "Status"), tr("القيمة", "Value")]} minWidth={520}>
              {data.latestSupplyOrders.map((order) => (
                <tr key={order.id}>
                  <td className="px-3 py-2.5 font-bold text-navy">{order.orderNumber}</td>
                  <td className="px-3 py-2.5 text-[11px] text-muted-foreground">{order.warehouse?.name}</td>
                  <td className="px-3 py-2.5"><DashStatus status={order.status} label={order.statusLabel} /></td>
                  <td className="px-3 py-2.5">{formatMoney(order.total)}</td>
                </tr>
              ))}
            </DashTable>
          )}
        </DashPanel>

        <DashPanel
          title={tr("أحدث طلبات المرضى", "Latest patient orders")}
          subtitle={tr("مراقبة للقراءة فقط", "Read-only monitoring")}
          action={<Link href="/admin/orders?tab=patient" className="text-[11px] font-bold text-brand-blue">{tr("كل الطلبات", "All orders")}</Link>}
        >
          {data.latestPatientOrders.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات مرضى.", "No patient orders.")}</p>
          ) : (
            <DashTable headers={[tr("الطلب", "Order"), tr("المريض", "Patient"), tr("الحالة", "Status"), tr("القيمة", "Value")]} minWidth={520}>
              {data.latestPatientOrders.map((order) => (
                <tr key={order.id}>
                  <td className="px-3 py-2.5 font-bold text-navy">{order.orderNumber}</td>
                  <td className="px-3 py-2.5 text-[11px] text-muted-foreground">{order.patient?.name}</td>
                  <td className="px-3 py-2.5"><DashStatus status={order.status} label={order.statusLabel} /></td>
                  <td className="px-3 py-2.5">{formatMoney(order.total)}</td>
                </tr>
              ))}
            </DashTable>
          )}
        </DashPanel>
      </div>

      <DashPanel
        className="mt-5"
        title={tr("أحدث النشاط", "Recent activity")}
        subtitle={tr("أحداث الإدارة وأحداث الطلبات في سجل واحد للقراءة.", "Admin actions and order events combined into one read-only log.")}
        action={<Link href="/admin/activity" className="text-[11px] font-bold text-brand-blue">{tr("سجل النشاط", "Activity log")}</Link>}
      >
        {data.recentActivity.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا يوجد نشاط.", "No activity.")}</p>
        ) : (
          <ul className="divide-y">
            {data.recentActivity.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                <span className="grid size-8 shrink-0 place-items-center rounded bg-muted text-muted-foreground">
                  <ArrowLeft className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-navy">{ACTION_LABEL[entry.action] ?? entry.actionLabel}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{entry.detail}</p>
                </div>
                <div className="text-end text-[10px] text-muted-foreground">
                  <p>{entry.actorName}</p>
                  <p>{new Date(entry.at).toLocaleString(lang === "en" ? "en-GB" : "ar-EG")}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DashPanel>

      <p className="mt-5 flex items-start gap-2 text-[10px] text-muted-foreground">
        <Warehouse className="mt-0.5 size-3.5 shrink-0" />
        {tr(
          "كل الأرقام مشتقة من بيانات العرض الحالية. لا توجد بيانات إنتاجية، ولا تُعدّل بوابة الإدارة طلبات المرضى أو التوريد.",
          "Every number is derived from current demo data. There is no production data, and the admin portal never mutates patient or supply orders.",
        )}
      </p>
    </>
  );
}
