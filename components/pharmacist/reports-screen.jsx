"use client";

import { useMemo } from "react";
import { BarChart3, Download, Package, ShoppingCart, TrendingUp, Wallet } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { getMockPharmacistService, MockPharmacistService } from "@/lib/pharmacist/services/mock-pharmacist-service";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount } from "@/lib/pharmacist/utils/pricing";
import {
  PhBadge,
  PhButton,
  PhEmpty,
  PhMoney,
  PhPageHead,
  PhPanel,
  PhRowsSkeleton,
  PhTable,
} from "./ui";

const STATUS_LABEL = {
  in_stock: { label: "متوفر", tone: "teal" },
  low_stock: { label: "منخفض", tone: "warning" },
  out_of_stock: { label: "نفد", tone: "error" },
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

export function ReportsScreen() {
  const { service: ctxService } = usePharmacist();
  const service = useMemo(
    () => (ctxService instanceof MockPharmacistService ? ctxService : getMockPharmacistService()),
    [ctxService],
  );

  const reports = useAsyncData(() => service.getReports(), "pharmacist-reports");
  const data = reports.data;

  const exportPurchases = () => {
    if (!data) return;
    exportCsv(
      "pharmacist-monthly-purchases.csv",
      ["الشهر", "عدد الطلبات", "عدد الأصناف", "إجمالي المشتريات (ج.م)"],
      data.monthlyPurchases.map((r) => [r.monthLabel, r.ordersCount, r.itemsCount, r.total]),
    );
  };

  const exportSales = () => {
    if (!data) return;
    exportCsv(
      "pharmacist-monthly-sales.csv",
      ["الشهر", "عدد الروشتات", "الوحدات المباعة", "إجمالي المبيعات (ج.م)", "الهامش التقديري (ج.م)"],
      data.monthlySales.map((r) => [r.monthLabel, r.prescriptionsCount, r.unitsSold, r.totalSales, r.estimatedMargin]),
    );
  };

  const exportTopInventory = () => {
    if (!data) return;
    exportCsv(
      "pharmacist-top-inventory.csv",
      ["الدواء", "الشكل", "الكمية الحالية", "السعر (ج.م)", "قيمة المخزون (ج.م)", "الوحدات المتحركة"],
      data.topInventory.map((r) => [r.nameAr, r.form, r.quantity, r.price, r.stockValue, r.movedUnits]),
    );
  };

  return (
    <div dir="rtl">
      <PhPageHead
        title="التقارير والتحليلات"
        subtitle="ملخص المشتريات والمبيعات والأصناف الأكثر حركة بناءً على المخزون والطلبات الحالية."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "التقارير" }]}
      />

      {reports.loading ? (
        <PhRowsSkeleton rows={5} />
      ) : reports.error ? (
        <PhEmpty title="تعذّر تحميل التقارير" body={reports.error} action={<PhButton onClick={reports.reload}>إعادة المحاولة</PhButton>} />
      ) : data ? (
        <div className="space-y-6">
          {/* 4 Summary Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard icon={Wallet} label="إجمالي المشتريات" value={<PhMoney value={data.summary.totalPurchases} strong />} tone="blue" />
            <StatCard icon={TrendingUp} label="إجمالي المبيعات" value={<PhMoney value={data.summary.totalSales} strong />} tone="teal" />
            <StatCard icon={ShoppingCart} label="عدد الطلبات" value={formatCount(data.summary.ordersCount)} tone="navy" />
            <StatCard icon={BarChart3} label="متوسط قيمة الطلب" value={<PhMoney value={data.summary.averageOrderValue} strong />} tone="blue" />
          </div>

          {/* Monthly Purchases */}
          <PhPanel
            title="تقرير المشتريات الشهري"
            subtitle="محسوب من طلبات التوريد النشطة"
            action={
              <PhButton size="sm" variant="outline" onClick={exportPurchases}>
                <Download className="size-3.5" /> تصدير CSV
              </PhButton>
            }
          >
            <PhTable headers={["الشهر", "عدد الطلبات", "إجمالي العبوات", "إجمالي المشتريات"]}>
              {data.monthlyPurchases.map((row) => (
                <tr key={row.monthKey} className="hover:bg-muted/40">
                  <td className="px-3 py-3 font-bold text-navy">{row.monthLabel}</td>
                  <td className="tabular px-3 py-3">{formatCount(row.ordersCount)}</td>
                  <td className="tabular px-3 py-3">{formatCount(row.itemsCount)}</td>
                  <td className="px-3 py-3"><PhMoney value={row.total} strong /></td>
                </tr>
              ))}
            </PhTable>
          </PhPanel>

          {/* Monthly Sales */}
          <PhPanel
            title="تقرير المبيعات الشهري"
            subtitle="تقدير المبيعات والروشتات الشهرية"
            action={
              <PhButton size="sm" variant="outline" onClick={exportSales}>
                <Download className="size-3.5" /> تصدير CSV
              </PhButton>
            }
          >
            <PhTable headers={["الشهر", "عدد الروشتات", "الوحدات المباعة", "إجمالي المبيعات", "الهامش التقديري"]}>
              {data.monthlySales.map((row) => (
                <tr key={row.monthKey} className="hover:bg-muted/40">
                  <td className="px-3 py-3 font-bold text-navy">{row.monthLabel}</td>
                  <td className="tabular px-3 py-3">{formatCount(row.prescriptionsCount)}</td>
                  <td className="tabular px-3 py-3">{formatCount(row.unitsSold)}</td>
                  <td className="px-3 py-3"><PhMoney value={row.totalSales} strong /></td>
                  <td className="px-3 py-3 text-teal"><PhMoney value={row.estimatedMargin} strong /></td>
                </tr>
              ))}
            </PhTable>
          </PhPanel>

          {/* Top 10 Moving Inventory */}
          <PhPanel
            title="تقرير المخزون (أعلى ١٠ أصناف حركة)"
            subtitle="مرتبة حسب حجم حركات الصرف والتوريد"
            action={
              <PhButton size="sm" variant="outline" onClick={exportTopInventory}>
                <Download className="size-3.5" /> تصدير CSV
              </PhButton>
            }
          >
            <PhTable headers={["#", "الدواء", "الشكل", "الكمية المتاحة", "السعر", "قيمة المخزون", "وحدات الحركة", "الحالة"]}>
              {data.topInventory.map((item, idx) => {
                const st = STATUS_LABEL[item.status] ?? STATUS_LABEL.in_stock;
                return (
                  <tr key={item.id} className="hover:bg-muted/40">
                    <td className="tabular px-3 py-3 text-muted-foreground">{formatCount(idx + 1)}</td>
                    <td className="px-3 py-3 font-bold text-navy">{item.nameAr}</td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{item.form}</td>
                    <td className="tabular px-3 py-3 font-semibold">{formatCount(item.quantity)}</td>
                    <td className="px-3 py-3"><PhMoney value={item.price} /></td>
                    <td className="px-3 py-3"><PhMoney value={item.stockValue} strong /></td>
                    <td className="tabular px-3 py-3 font-bold text-brand-blue">{formatCount(item.movedUnits)}</td>
                    <td className="px-3 py-3"><PhBadge tone={st.tone}>{st.label}</PhBadge></td>
                  </tr>
                );
              })}
            </PhTable>
          </PhPanel>

          <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <Package className="size-3.5" /> القيم محسوبة آليًا من بيانات المخزون والطلبات التجريبية الحالية.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone = "blue" }) {
  const iconTone =
    tone === "teal"
      ? "bg-soft-teal text-teal"
      : tone === "navy"
        ? "bg-navy/10 text-navy"
        : "bg-soft-blue text-brand-blue";
  return (
    <div className="flex items-center justify-between border bg-card p-4">
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="mt-1 text-xl font-bold text-navy">{value}</p>
      </div>
      <span className={`grid size-10 place-items-center rounded ${iconTone}`}>
        <Icon className="size-5" />
      </span>
    </div>
  );
}
