"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Filter, Pencil, Plus, Search, X } from "lucide-react";
import { formatCount, formatMoney } from "@/lib/pharmacist/utils/pricing";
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
  DashPagination,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
  DashStatus,
  DashTable,
  SearchInput,
} from "@/components/dashboard/ui";

const EMPTY = { q: "", category: "", form: "", stock: "", published: "", sort: "name_asc" };

export function WarehouseMedicinesScreen() {
  const { service } = useWarehouse();
  const { tr } = useDashboardLocale();
  const [filters, setFilters] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const options = useAsyncData(() => service.getFilterOptions(), "warehouse-filter-options");
  const { data, loading, error, reload } = useAsyncData(
    () => service.getCatalog({ ...filters, page }),
    `warehouse-catalog-${JSON.stringify(filters)}-${page}`,
  );

  function set(key, value) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }

  const hasFilters = Object.entries(filters).some(([key, value]) => key !== "sort" && value !== "");

  return (
    <>
      <DashPageHead
        title={tr("أدوية المخزن", "Warehouse medicines")}
        subtitle={tr(
          "الكتالوج المحلي للمخزن w1. هوية الدواء منفصلة عن المخزون والسعر، وأي تعديل هنا لا يغيّر بيانات مخزن آخر.",
          "The local catalogue for warehouse w1. Medicine identity is separate from stock and price; edits here never affect another warehouse.",
        )}
        breadcrumbs={[{ label: tr("لوحة المخزن", "Warehouse overview"), href: "/warehouse/dashboard" }, { label: tr("الأدوية", "Medicines") }]}
        action={
          <DashButton as="link" href="/warehouse/medicines/new" size="sm">
            <Plus className="size-3.5" /> {tr("إضافة دواء", "Add medicine")}
          </DashButton>
        }
      />

      <DashPanel title={tr("بحث وفلترة", "Search & filters")} className="mb-4">
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashField label={tr("بحث", "Search")} className="sm:col-span-2">
            <SearchInput
              value={filters.q}
              onChange={(e) => set("q", e.target.value)}
              placeholder={tr("الاسم العربي أو الإنجليزي أو الباركود", "Arabic/English name or barcode")}
            />
          </DashField>
          <DashField label={tr("التصنيف", "Category")}>
            <DashSelect value={filters.category} onChange={(e) => set("category", e.target.value)}>
              <option value="">{tr("كل التصنيفات", "All categories")}</option>
              {(options.data?.categories ?? []).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </DashSelect>
          </DashField>
          <DashField label={tr("الشكل الدوائي", "Dosage form")}>
            <DashSelect value={filters.form} onChange={(e) => set("form", e.target.value)}>
              <option value="">{tr("كل الأشكال", "All forms")}</option>
              {(options.data?.forms ?? []).map((f) => <option key={f} value={f}>{f}</option>)}
            </DashSelect>
          </DashField>
          <DashField label={tr("التوفر", "Stock status")}>
            <DashSelect value={filters.stock} onChange={(e) => set("stock", e.target.value)}>
              <option value="">{tr("كل حالات المخزون", "All stock states")}</option>
              <option value="in_stock">{tr("متوفر", "Available")}</option>
              <option value="low_stock">{tr("مخزون منخفض", "Low stock")}</option>
              <option value="out_of_stock">{tr("غير متوفر", "Out of stock")}</option>
            </DashSelect>
          </DashField>
          <DashField label={tr("النشر", "Publishing")}>
            <DashSelect value={filters.published} onChange={(e) => set("published", e.target.value)}>
              <option value="">{tr("الكل", "All")}</option>
              <option value="true">{tr("منشور", "Published")}</option>
              <option value="false">{tr("غير منشور", "Unpublished")}</option>
            </DashSelect>
          </DashField>
          <DashField label={tr("الترتيب", "Sort")}>
            <DashSelect value={filters.sort} onChange={(e) => set("sort", e.target.value)}>
              <option value="name_asc">{tr("الاسم أ–ي", "Name A–Z")}</option>
              <option value="name_desc">{tr("الاسم ي–أ", "Name Z–A")}</option>
              <option value="price_asc">{tr("السعر: الأقل", "Price: low")}</option>
              <option value="price_desc">{tr("السعر: الأعلى", "Price: high")}</option>
              <option value="quantity_asc">{tr("الكمية: الأقل", "Quantity: low")}</option>
              <option value="quantity_desc">{tr("الكمية: الأعلى", "Quantity: high")}</option>
              <option value="updated_desc">{tr("آخر تحديث", "Last updated")}</option>
            </DashSelect>
          </DashField>
          <div className="flex flex-wrap items-end gap-2">
            <DashButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setFilters(EMPTY);
                setPage(1);
                reload();
              }}
            >
              <Filter className="size-3.5" /> {tr("مسح", "Clear")}
            </DashButton>
            {data && <span className="text-[11px] text-muted-foreground">{tr("النتائج", "Results")}: {formatCount(data.total)}</span>}
          </div>
        </div>
      </DashPanel>

      {error && (
        <DashEmpty title={tr("تعذّر تحميل الكتالوج", "Catalogue could not be loaded")} body={error} action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>} />
      )}

      {!error && (
        <DashPanel
          title={tr("قائمة الأدوية", "Medicine list")}
          subtitle={
            data
              ? `${tr("المتوفر", "Available")}: ${formatCount(data.available)} · ${tr("منخفض", "Low")}: ${formatCount(data.low)} · ${tr("غير متوفر", "Out")}: ${formatCount(data.out)}`
              : undefined
          }
        >
          {loading ? (
            <DashRowsSkeleton rows={7} />
          ) : !data?.items?.length ? (
            <DashEmpty
              className="border-0"
              title={hasFilters ? tr("لا توجد أدوية مطابقة", "No matching medicines") : tr("لا توجد أدوية بعد", "No medicines yet")}
              body={hasFilters ? tr("غيّر كلمة البحث أو امسح الفلاتر.", "Change the search or clear filters.") : tr("أضف أول دواء إلى كتالوج هذا المخزن.", "Add the first medicine to this warehouse catalogue.")}
              action={hasFilters ? <DashButton type="button" variant="outline" onClick={() => { setFilters(EMPTY); setPage(1); }}>{tr("مسح الفلاتر", "Clear filters")}</DashButton> : <DashButton as="link" href="/warehouse/medicines/new">{tr("إضافة دواء", "Add medicine")}</DashButton>}
            />
          ) : (
            <>
              <DashTable
                headers={[tr("الدواء", "Medicine"), tr("الباركود", "Barcode"), tr("التصنيف", "Category"), tr("الشكل", "Form"), tr("المتاح", "Available"), tr("السعر", "Price"), tr("الحالة", "Status"), ""]}
                minWidth={860}
              >
                {data.items.map((medicine) => (
                  <tr key={medicine.id} className="hover:bg-muted/30">
                    <td className="px-3 py-3">
                      <Link href={`/warehouse/medicines/${medicine.id}`} className="block font-bold text-brand-blue hover:underline">{medicine.nameAr}</Link>
                      <span className="block text-[10px] text-muted-foreground" dir="ltr">{medicine.name} · {medicine.strength}</span>
                      {!medicine.isPublished && <span className="mt-0.5 inline-block text-[9px] font-bold text-warning">{tr("غير منشور", "Unpublished")}</span>}
                    </td>
                    <td className="px-3 py-3 font-brand text-[10px] text-muted-foreground" dir="ltr">{medicine.barcode || "—"}</td>
                    <td className="px-3 py-3">{medicine.category}</td>
                    <td className="px-3 py-3">{medicine.form}</td>
                    <td className="tabular px-3 py-3">
                      <span className="font-bold text-navy">{formatCount(medicine.availableQuantity)}</span>
                      {medicine.reservedQuantity > 0 && <span className="block text-[9px] text-muted-foreground">{tr("محجوز", "Reserved")} {formatCount(medicine.reservedQuantity)}</span>}
                    </td>
                    <td className="px-3 py-3"><DashMoney value={medicine.effectivePrice} /></td>
                    <td className="px-3 py-3"><DashStatus status={medicine.availability} /></td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/warehouse/medicines/${medicine.id}`} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue">
                          {tr("تفاصيل", "Details")} <ArrowLeft className="size-3" />
                        </Link>
                        <Link href={`/warehouse/medicines/${medicine.id}/edit`} aria-label={tr(`تعديل ${medicine.nameAr}`, `Edit ${medicine.name}`)} className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground hover:text-navy">
                          <Pencil className="size-3" /> {tr("تعديل", "Edit")}
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </DashTable>
              <DashPagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} labels={{ previous: tr("السابق", "Previous"), next: tr("التالي", "Next"), of: tr("من", "of") }} />
            </>
          )}
        </DashPanel>
      )}

      <p className="mt-4 flex items-start gap-2 text-[10px] text-muted-foreground">
        <Search className="mt-0.5 size-3.5 shrink-0" />
        {tr(
          "الكتالوج هنا خاص بالمخزن w1. بيانات الهوية لا تتضمن أسعارًا تاريخية، والمخزون يُدار عبر حركات مسجلة وليس بتعديل صامت.",
          "This catalogue belongs to warehouse w1. Identity data holds no historical prices, and stock changes only through recorded movements.",
        )}
      </p>
    </>
  );
}
