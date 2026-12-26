"use client";

import { useMemo } from "react";
import { BarChart3, Building2, ClipboardList, Download, TrendingUp, Wallet } from "lucide-react";
import { toast } from "sonner";
import { useWarehouse } from "./warehouse-provider";
import { getMockWarehouseService, MockWarehouseService } from "@/lib/warehouse/mock-warehouse-service";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount } from "@/lib/pharmacist/utils/pricing";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashMetric,
  DashMoney,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashStatus,
  DashTable,
} from "@/components/dashboard/ui";

const RETURN_STATUS_LABEL = {
  pending: "قيد المراجعة",
  approved: "موافق عليه",
  rejected: "مرفوض",
  received: "تم الاستلام",
};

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

export function WarehouseReportsScreen() {
  const { service: ctxService } = useWarehouse();
  const service = useMemo(
    () => (ctxService instanceof MockWarehouseService ? ctxService : getMockWarehouseService()),
    [ctxService],
  );

  const reports = useAsyncData(() => service.getReports(), "warehouse-reports");
  const data = reports.data;

  const exportSales = () => {
    if (!data) return;
    exportCsv(
      "warehouse-monthly-sales.csv",
      ["الشهر", "عدد الطلبات", "الشحنات المكتملة", "إجمالي المبيعات (ج.م)"],
      data.monthlySales.map((r) => [r.monthLabel, r.ordersCount, r.shipmentsCount, r.totalSales]),
    );
  };

  const exportInventory = () => {
    if (!data) return;
    exportCsv(
      "warehouse-top-inventory.csv",
      ["الدواء", "الشكل", "الرصيد الكلي", "المتاح", "السعر الأساسي", "قيمة المخزون", "وحدات الحركة"],
      data.topInventory.map((r) => [r.nameAr, r.form, r.quantity, r.availableQuantity, r.basePrice, r.stockValue, r.movedUnits]),
    );
  };

  const exportCustomers = () => {
    if (!data) return;
    exportCsv(
      "warehouse-top-customers.csv",
      ["الصيدلية", "المدينة", "التصنيف", "عدد الطلبات", "إجمالي المشتريات (ج.م)", "الحالة"],
      data.topCustomers.map((r) => [r.name, r.city, r.tier, r.ordersCount, r.totalPurchases, r.status]),
    );
  };

  const exportReturns = () => {
    if (!data) return;
    exportCsv(
      "warehouse-returns-summary.csv",
      ["الحالة", "عدد المرتجعات", "إجمالي الوحدات", "إجمالي القيمة (ج.م)"],
      data.returnsSummary.map((r) => [RETURN_STATUS_LABEL[r.status] ?? r.status, r.count, r.totalUnits, r.totalValue]),
    );
  };

  return (
    <div dir="rtl">
      <DashPageHead
        title="تقارير المخزن"
        subtitle="تقارير المبيعات، حركة المخزون، كبار العملاء، وملخص المرتجعات مع التصدير CSV."
        breadcrumbs={[{ label: "لوحة المخزن", href: "/warehouse/dashboard" }, { label: "التقارير" }]}
      />

      {reports.loading ? (
        <DashRowsSkeleton rows={5} />
      ) : reports.error ? (
        <DashEmpty title="تعذّر تحميل التقارير" body={reports.error} action={<DashButton onClick={reports.reload}>إعادة المحاولة</DashButton>} />
      ) : data ? (
        <div className="space-y-6">
          {/* 4 Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <DashMetric icon={Wallet} label="إجمالي المبيعات" value={<DashMoney value={data.summary.totalSales} strong />} tone="teal" />
            <DashMetric icon={ClipboardList} label="عدد الطلبات" value={formatCount(data.summary.ordersCount)} tone="blue" />
            <DashMetric icon={Building2} label="عدد العملاء" value={formatCount(data.summary.customersCount)} tone="navy" />
            <DashMetric icon={TrendingUp} label="متوسط قيمة الطلب" value={<DashMoney value={data.summary.averageOrderValue} strong />} tone="blue" />
          </div>

          {/* Monthly Sales */}
          <DashPanel
            title="تقرير المبيعات الشهري"
            subtitle="تطور المبيعات والطلبات الشهرية للمخزن"
            action={
              <DashButton size="sm" variant="outline" onClick={exportSales}>
                <Download className="size-3.5" /> تصدير CSV
              </DashButton>
            }
          >
            <DashTable headers={["الشهر", "عدد الطلبات", "شحنات مكتملة/جاهزة", "إجمالي المبيعات"]}>
              {data.monthlySales.map((row) => (
                <tr key={row.monthKey} className="hover:bg-muted/40">
                  <td className="px-3 py-3 font-bold text-navy">{row.monthLabel}</td>
                  <td className="tabular px-3 py-3">{formatCount(row.ordersCount)}</td>
                  <td className="tabular px-3 py-3">{formatCount(row.shipmentsCount)}</td>
                  <td className="px-3 py-3"><DashMoney value={row.totalSales} strong /></td>
                </tr>
              ))}
            </DashTable>
          </DashPanel>

          {/* Top 10 Inventory */}
          <DashPanel
            title="تقرير المخزون (أعلى ١٠ أصناف حركة)"
            subtitle="الأصناف الأعلى دورانًا في حركات المخزن"
            action={
              <DashButton size="sm" variant="outline" onClick={exportInventory}>
                <Download className="size-3.5" /> تصدير CSV
              </DashButton>
            }
          >
            <DashTable headers={["#", "الدواء", "الشكل", "الرصيد الكلي", "المتاح", "السعر", "قيمة المخزون", "وحدات الحركة"]}>
              {data.topInventory.map((item, idx) => (
                <tr key={item.medicineId} className="hover:bg-muted/40">
                  <td className="tabular px-3 py-3 text-muted-foreground">{formatCount(idx + 1)}</td>
                  <td className="px-3 py-3 font-bold text-navy">{item.nameAr}</td>
                  <td className="px-3 py-3 text-xs text-muted-foreground">{item.form}</td>
                  <td className="tabular px-3 py-3">{formatCount(item.quantity)}</td>
                  <td className="tabular px-3 py-3 font-semibold text-teal">{formatCount(item.availableQuantity)}</td>
                  <td className="px-3 py-3"><DashMoney value={item.basePrice} /></td>
                  <td className="px-3 py-3"><DashMoney value={item.stockValue} strong /></td>
                  <td className="tabular px-3 py-3 font-bold text-brand-blue">{formatCount(item.movedUnits)}</td>
                </tr>
              ))}
            </DashTable>
          </DashPanel>

          {/* Top 10 Customers */}
          <DashPanel
            title="تقرير العملاء (أعلى ١٠ صيدليات شراءً)"
            subtitle="مرتبة حسب إجمالي قيمة المشتريات"
            action={
              <DashButton size="sm" variant="outline" onClick={exportCustomers}>
                <Download className="size-3.5" /> تصدير CSV
              </DashButton>
            }
          >
            <DashTable headers={["#", "الصيدلية", "المدينة", "التصنيف", "عدد الطلبات", "إجمالي المشتريات", "الحالة"]}>
              {data.topCustomers.map((c, idx) => (
                <tr key={c.id} className="hover:bg-muted/40">
                  <td className="tabular px-3 py-3 text-muted-foreground">{formatCount(idx + 1)}</td>
                  <td className="px-3 py-3 font-bold text-navy">{c.name}</td>
                  <td className="px-3 py-3 text-xs">{c.city}</td>
                  <td className="px-3 py-3"><DashBadge tone={c.tier === "A" ? "teal" : c.tier === "B" ? "blue" : "muted"}>فئة {c.tier}</DashBadge></td>
                  <td className="tabular px-3 py-3">{formatCount(c.ordersCount)}</td>
                  <td className="px-3 py-3"><DashMoney value={c.totalPurchases} strong /></td>
                  <td className="px-3 py-3"><DashStatus status={c.status} /></td>
                </tr>
              ))}
            </DashTable>
          </DashPanel>

          {/* Returns Summary */}
          <DashPanel
            title="تقرير المرتجعات (ملخص الحالات)"
            subtitle="إجمالي طلبات المرتجع والكميات والقيم حسب الحالة"
            action={
              <DashButton size="sm" variant="outline" onClick={exportReturns}>
                <Download className="size-3.5" /> تصدير CSV
              </DashButton>
            }
          >
            <DashTable headers={["الحالة", "عدد الطلبات", "إجمالي الوحدات", "إجمالي القيمة"]}>
              {data.returnsSummary.map((row) => (
                <tr key={row.status} className="hover:bg-muted/40">
                  <td className="px-3 py-3"><DashStatus status={row.status} label={RETURN_STATUS_LABEL[row.status]} /></td>
                  <td className="tabular px-3 py-3 font-bold text-navy">{formatCount(row.count)}</td>
                  <td className="tabular px-3 py-3">{formatCount(row.totalUnits)}</td>
                  <td className="px-3 py-3"><DashMoney value={row.totalValue} strong /></td>
                </tr>
              ))}
            </DashTable>
          </DashPanel>

          <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <BarChart3 className="size-3.5" /> الأرقام محسوبة من سجلات المخزون والطلبات والعملاء والمرتجعات الحالية.
          </p>
        </div>
      ) : null}
    </div>
  );
}
