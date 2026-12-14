"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ClipboardList, Filter, RefreshCw, Search } from "lucide-react";
import { formatCount, formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useWarehouse } from "./warehouse-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashButton,
  DashEmpty,
  DashField,
  DashInput,
  DashMoney,
  DashPageHead,
  DashPanel,
  DashPagination,
  DashRowsSkeleton,
  DashSelect,
  DashStatus,
  DashTable,
  SearchInput,
} from "@/components/dashboard/ui";

const STATUS_OPTIONS = [
  ["", "كل الحالات", "All statuses"],
  ["pending", "قيد الانتظار", "Pending"],
  ["under_review", "تحت المراجعة", "Under review"],
  ["accepted", "مقبول", "Accepted"],
  ["rejected", "مرفوض", "Rejected"],
  ["preparing", "قيد التجهيز", "Preparing"],
  ["ready", "جاهز", "Ready"],
  ["completed", "مكتمل", "Completed"],
];

const EMPTY_FILTERS = { q: "", status: "", dateFrom: "", dateTo: "", minTotal: "", maxTotal: "", sort: "newest" };

export function WarehouseOrdersScreen() {
  const { service } = useWarehouse();
  const { tr } = useDashboardLocale();
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") ?? "";
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, status: initialStatus });
  const [applied, setApplied] = useState({ ...EMPTY_FILTERS, status: initialStatus });
  const [page, setPage] = useState(1);

  const query = useMemo(() => ({ ...applied, page }), [applied, page]);
  const { data, loading, error, reload } = useAsyncData(
    () => service.getOrders(query),
    `warehouse-orders-${JSON.stringify(query)}`,
  );

  function apply(event) {
    event.preventDefault();
    setApplied({ ...filters });
    setPage(1);
  }

  function clear() {
    setFilters({ ...EMPTY_FILTERS });
    setApplied({ ...EMPTY_FILTERS });
    setPage(1);
  }

  const hasFilters = Boolean(
    applied.q || applied.status || applied.dateFrom || applied.dateTo || applied.minTotal || applied.maxTotal,
  );

  return (
    <>
      <DashPageHead
        title={tr("طلبات شراء الصيدليات", "Pharmacy purchase orders")}
        subtitle={tr(
          "طلبات التوريد التي أنشأتها الصيدليات من مسار الشراء الحالي. الطلب هنا هو نفس السجل الذي تراه الصيدلية — لا يوجد نموذج ثانٍ.",
          "Supply orders created by pharmacies in the existing purchase flow. Each row is the same record the pharmacy sees — there is no second order model.",
        )}
        breadcrumbs={[{ label: tr("لوحة المخزن", "Warehouse overview"), href: "/warehouse/dashboard" }, { label: tr("طلبات الشراء", "Purchase orders") }]}
        action={
          <DashButton type="button" variant="outline" size="sm" onClick={reload}>
            <RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}
          </DashButton>
        }
      />

      {data && (
        <div className="mb-4 flex flex-wrap gap-2">
          {[
            { key: "", label: tr("الكل", "All"), value: data.counts.all },
            { key: "pending", label: tr("جديدة", "New"), value: data.counts.pending },
            { key: "under_review", label: tr("مراجعة", "Review"), value: data.counts.underReview },
            { key: "accepted", label: tr("مقبولة", "Accepted"), value: data.counts.accepted },
            { key: "preparing", label: tr("تجهيز", "Preparing"), value: data.counts.preparing },
            { key: "ready", label: tr("جاهزة", "Ready"), value: data.counts.ready },
            { key: "completed", label: tr("مكتملة", "Completed"), value: data.counts.completed },
            { key: "rejected", label: tr("مرفوضة", "Rejected"), value: data.counts.rejected },
          ].map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => {
                const next = { ...filters, status: chip.key };
                setFilters(next);
                setApplied(next);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                applied.status === chip.key ? "border-navy bg-navy text-white" : "bg-card text-muted-foreground hover:bg-muted"
              }`}
            >
              {chip.label}
              <span className="tabular rounded-full bg-white/20 px-1.5">{formatCount(chip.value)}</span>
            </button>
          ))}
        </div>
      )}

      <DashPanel className="mb-4" title={tr("بحث وفلترة", "Search & filters")}>
        <form onSubmit={apply} className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashField label={tr("بحث", "Search")} className="sm:col-span-2">
            <SearchInput
              name="q"
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder={tr("رقم الطلب أو اسم الصيدلية أو الدواء", "Order number, pharmacy or medicine")}
            />
          </DashField>
          <DashField label={tr("الحالة", "Status")}>
            <DashSelect value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              {STATUS_OPTIONS.map(([value, ar, en]) => (
                <option key={value} value={value}>{tr(ar, en)}</option>
              ))}
            </DashSelect>
          </DashField>
          <DashField label={tr("الترتيب", "Sort")}>
            <DashSelect value={filters.sort} onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}>
              <option value="newest">{tr("الأحدث", "Newest")}</option>
              <option value="oldest">{tr("الأقدم", "Oldest")}</option>
              <option value="value_desc">{tr("القيمة: الأعلى", "Value: high")}</option>
              <option value="value_asc">{tr("القيمة: الأقل", "Value: low")}</option>
            </DashSelect>
          </DashField>
          <DashField label={tr("من تاريخ", "From date")}>
            <DashInput type="date" value={filters.dateFrom} onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))} />
          </DashField>
          <DashField label={tr("إلى تاريخ", "To date")}>
            <DashInput type="date" value={filters.dateTo} onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))} />
          </DashField>
          <DashField label={tr("أقل قيمة", "Min value")}>
            <DashInput type="number" min="0" inputMode="numeric" value={filters.minTotal} onChange={(e) => setFilters((f) => ({ ...f, minTotal: e.target.value }))} />
          </DashField>
          <DashField label={tr("أعلى قيمة", "Max value")}>
            <DashInput type="number" min="0" inputMode="numeric" value={filters.maxTotal} onChange={(e) => setFilters((f) => ({ ...f, maxTotal: e.target.value }))} />
          </DashField>
          <div className="flex flex-wrap items-end gap-2 sm:col-span-2 xl:col-span-4">
            <DashButton type="submit" size="sm"><Search className="size-3.5" /> {tr("تطبيق", "Apply")}</DashButton>
            <DashButton type="button" size="sm" variant="outline" onClick={clear}><Filter className="size-3.5" /> {tr("مسح الفلاتر", "Clear filters")}</DashButton>
            {data && (
              <span className="ms-auto text-[11px] text-muted-foreground">
                {tr("النتائج", "Results")}: {formatCount(data.total)} · {tr("القيمة", "Value")}: {formatMoney(data.totalValue)}
              </span>
            )}
          </div>
        </form>
      </DashPanel>

      {error && (
        <DashEmpty
          title={tr("تعذّر تحميل الطلبات", "Orders could not be loaded")}
          body={error}
          action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
        />
      )}

      {!error && (
        <DashPanel title={tr("قائمة الطلبات", "Order list")} subtitle={tr("أحدث طلب يظهر أولًا بحسب الترتيب المحدد.", "Newest first by the selected sort.")}>
          {loading ? (
            <DashRowsSkeleton rows={6} />
          ) : !data?.items?.length ? (
            <DashEmpty
              className="border-0"
              title={hasFilters ? tr("لا توجد طلبات مطابقة", "No matching orders") : tr("لا توجد طلبات شراء بعد", "No purchase orders yet")}
              body={
                hasFilters
                  ? tr("عدّل البحث أو امسح الفلاتر لعرض كل الطلبات.", "Change your search or clear filters to see all orders.")
                  : tr("عندما تنشئ صيدلية طلب شراء لهذا المخزن سيظهر هنا تلقائيًا.", "When a pharmacy creates a purchase order for this warehouse it appears here automatically.")
              }
              action={hasFilters ? <DashButton type="button" variant="outline" onClick={clear}>{tr("مسح الفلاتر", "Clear filters")}</DashButton> : undefined}
            />
          ) : (
            <>
              <DashTable
                headers={[
                  tr("رقم الطلب", "Order"),
                  tr("الصيدلية", "Pharmacy"),
                  tr("التاريخ", "Date"),
                  tr("الأصناف", "Items"),
                  tr("الكمية", "Qty"),
                  tr("الإجمالي", "Total"),
                  tr("الحالة", "Status"),
                  "",
                ]}
                minWidth={860}
              >
                {data.items.map((order) => (
                  <tr key={order.id} className="hover:bg-muted/30">
                    <td className="px-3 py-3">
                      <Link href={`/warehouse/orders/${order.id}`} className="font-bold text-brand-blue hover:underline">{order.orderNumber}</Link>
                      <span className="block text-[10px] text-muted-foreground">{tr("آخر تحديث", "Updated")} {formatDate(order.updatedAt)}</span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="block font-semibold text-navy">{order.pharmacy?.name}</span>
                      <span className="block text-[10px] text-muted-foreground">{order.pharmacy?.pharmacistName}</span>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{formatDate(order.createdAt)}</td>
                    <td className="tabular px-3 py-3">{formatCount(order.itemCount)}</td>
                    <td className="tabular px-3 py-3">{formatCount(order.totalQuantity)}</td>
                    <td className="px-3 py-3"><DashMoney value={order.total} strong /></td>
                    <td className="px-3 py-3"><DashStatus status={order.status} /></td>
                    <td className="px-3 py-3 text-end">
                      <Link href={`/warehouse/orders/${order.id}`} className="inline-flex items-center gap-1 text-xs font-bold text-brand-blue">
                        {tr("تفاصيل", "Details")} <ArrowLeft className="size-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </DashTable>
              <DashPagination
                page={data.page}
                pages={data.pages}
                total={data.total}
                onPage={setPage}
                labels={{ previous: tr("السابق", "Previous"), next: tr("التالي", "Next"), of: tr("من", "of") }}
              />
            </>
          )}
        </DashPanel>
      )}

      <p className="mt-4 flex items-start gap-2 text-[10px] text-muted-foreground">
        <ClipboardList className="mt-0.5 size-3.5 shrink-0" />
        {tr(
          "الطلبات هنا مرتبطة بمسار الصيدلي وليست طلبات المرضى. لا توجد أي صلاحية لتغيير الطلب قبل فتحه واختيار انتقال صالح.",
          "These are pharmacy-to-warehouse orders, separate from patient orders. Status changes are only possible through valid transitions on the detail screen.",
        )}
      </p>
    </>
  );
}
