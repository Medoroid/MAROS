"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, Eye, Pill, RefreshCw } from "lucide-react";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { categories as pharmacistCategories } from "@/lib/pharmacist/mock-data/categories";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashField,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
  DashTable,
  SearchInput,
} from "@/components/dashboard/ui";
import { AdminPagination } from "./shared";

const DUPLICATE_OPTIONS = [
  ["", "كل الأدوية"],
  ["all", "تحتاج مراجعة تكرار"],
  ["shared", "تشترك في المادة الفعالة"],
];

export function AdminCatalogScreen() {
  const { service } = useAdmin();
  const { tr } = useDashboardLocale();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [duplicates, setDuplicates] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsyncData(
    () => service.getCatalog({ q, category, duplicates, page }),
    `admin-catalog-${q}-${category}-${duplicates}-${page}`,
  );

  return (
    <>
      <DashPageHead
        title={tr("كتالوج الأدوية", "Medicine catalogue")}
        subtitle={tr(
          "مراجعة مركزية لهوية الأدوية وعروض المخازن وكشف التكرار. الكتالوج الرئيسي للقراءة فقط في هذه النسخة؛ إدارة العروض والمخزون تبقى في بوابة المخزن.",
          "Central review of medicine identity, warehouse offers, and duplicate detection. The master catalogue is read-only here; offers and stock remain managed by the warehouse portal.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("كتالوج الأدوية", "Catalogue") }]}
        action={<DashButton type="button" variant="outline" size="sm" onClick={reload}><RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>}
      />

      {data && (
        <div className="mb-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => { setDuplicates(""); setPage(1); }} aria-pressed={duplicates === ""} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${duplicates === "" ? "border-navy bg-navy text-white" : "bg-card text-muted-foreground hover:bg-muted"}`}>
            {tr("كل الأدوية", "All medicines")} <span className="tabular">{data.counts.all}</span>
          </button>
          <button type="button" onClick={() => { setDuplicates("all"); setPage(1); }} aria-pressed={duplicates === "all"} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${duplicates === "all" ? "border-warning bg-warning text-white" : "bg-card text-warning hover:bg-muted"}`}>
            <AlertTriangle className="size-3" /> {tr("تحتاج مراجعة تكرار", "Need duplicate review")} <span className="tabular">{data.counts.duplicates}</span>
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-[11px] text-muted-foreground">
            {tr("غير متوفر في كل العروض", "Unavailable in every offer")} <strong className="tabular text-destructive">{data.counts.unavailable}</strong>
          </span>
        </div>
      )}

      <DashPanel className="mb-4" title={tr("بحث وفلترة", "Search & filters")}>
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashField label={tr("بحث", "Search")} className="sm:col-span-2">
            <SearchInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={tr("الاسم أو المادة الفعالة", "Name or active ingredient")} />
          </DashField>
          <DashField label={tr("التصنيف", "Category")}>
            <DashSelect value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
              <option value="">{tr("كل التصنيفات", "All categories")}</option>
              {pharmacistCategories.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </DashSelect>
          </DashField>
          <DashField label={tr("كشف التكرار", "Duplicate review")}>
            <DashSelect value={duplicates} onChange={(e) => { setDuplicates(e.target.value); setPage(1); }}>
              {DUPLICATE_OPTIONS.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
            </DashSelect>
          </DashField>
        </div>
        {(q || category || duplicates) && (
          <div className="border-t px-4 py-2">
            <button type="button" onClick={() => { setQ(""); setCategory(""); setDuplicates(""); setPage(1); }} className="text-[11px] font-bold text-brand-blue">{tr("مسح الفلاتر", "Clear filters")}</button>
          </div>
        )}
      </DashPanel>

      {error && <DashEmpty title={tr("تعذّر تحميل الكتالوج", "Catalogue could not be loaded")} body={error} action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>} />}

      {!error && (
        <DashPanel title={tr("قائمة الأدوية", "Medicine list")} subtitle={data ? tr(`${data.total} دواءً مطابقًا`, `${data.total} matching medicines`) : undefined}>
          {loading ? (
            <DashRowsSkeleton rows={8} />
          ) : !data?.items?.length ? (
            <DashEmpty className="border-0" title={tr("لا توجد أدوية مطابقة", "No matching medicines")} body={tr("غيّر البحث أو التصنيف.", "Change the search or category.")} />
          ) : (
            <>
              <DashTable headers={[tr("الدواء", "Medicine"), tr("التصنيف", "Category"), tr("العروض", "Offers"), tr("نطاق السعر", "Price range"), tr("المخزون المتاح", "Available stock"), tr("مراجعة", "Review"), ""]} minWidth={1000}>
                {data.items.map((medicine) => (
                  <tr key={medicine.id} className="hover:bg-muted/30">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className="grid size-7 shrink-0 place-items-center rounded bg-soft-blue text-brand-blue"><Pill className="size-3.5" /></span>
                        <div>
                          <Link href={`/admin/medicines/${medicine.id}`} className="font-bold text-navy hover:text-brand-blue">{medicine.nameAr}</Link>
                          <span className="block text-[10px] text-muted-foreground" dir="ltr">{medicine.name} · {medicine.strength}</span>
                          <span className="block text-[9px] text-muted-foreground">{medicine.activeIngredient}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[11px]">{medicine.categoryLabel}</td>
                    <td className="px-3 py-3">
                      <span className="tabular font-semibold text-navy">{medicine.offers}</span>
                      <span className="block text-[9px] text-muted-foreground">{tr(`${medicine.warehouses} مخزن`, `${medicine.warehouses} warehouses`)}</span>
                    </td>
                    <td className="px-3 py-3 text-[11px]">
                      {medicine.minPrice == null ? "—" : medicine.minPrice === medicine.maxPrice ? formatMoney(medicine.minPrice) : `${formatMoney(medicine.minPrice)} – ${formatMoney(medicine.maxPrice)}`}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`tabular font-bold ${medicine.totalAvailable > 0 ? "text-navy" : "text-destructive"}`}>{formatCount(medicine.totalAvailable)}</span>
                      <span className="mt-0.5 flex flex-wrap gap-1">
                        {medicine.outOffers > 0 && <DashBadge tone="muted">{tr(`غير متوفر ${medicine.outOffers}`, `${medicine.outOffers} out`)}</DashBadge>}
                        {medicine.lowOffers > 0 && <DashBadge tone="warning">{tr(`منخفض ${medicine.lowOffers}`, `${medicine.lowOffers} low`)}</DashBadge>}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {medicine.duplicateName ? (
                        <DashBadge tone="error">{tr("اسم مكرر", "Duplicate name")}</DashBadge>
                      ) : medicine.sharedIngredient ? (
                        <DashBadge tone="warning">{tr("مادة فعالة مشتركة", "Shared ingredient")}</DashBadge>
                      ) : (
                        <DashBadge tone="teal">{tr("سليم", "Clear")}</DashBadge>
                      )}
                    </td>
                    <td className="px-3 py-3 text-end">
                      <Link href={`/admin/medicines/${medicine.id}`} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue hover:underline"><Eye className="size-3" /> {tr("التفاصيل", "Details")}</Link>
                    </td>
                  </tr>
                ))}
              </DashTable>
              <AdminPagination data={data} onPage={setPage} />
            </>
          )}
        </DashPanel>
      )}

      <p className="mt-4 text-[10px] text-muted-foreground">
        {tr(
          "كشف التكرار يعتمد على تطابق الاسم أو اشتراك المادة الفعالة في كتالوج العرض. لا يعني حكمًا طبيًا ولا يعدّل الكتالوج.",
          "Duplicate detection uses exact name or shared active ingredient in the demo catalogue. It is not a medical judgement and never edits the catalogue.",
        )}
      </p>
    </>
  );
}
