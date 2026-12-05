"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, RotateCcw, Search, ShoppingCart, X } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { PhBadge, PhButton, PhEmpty, PhField, PhInput, PhMoney, PhPageHead, PhPanel, PhRowsSkeleton, PhSelect, PhTable } from "./ui";
import { formatCount } from "@/lib/pharmacist/utils/pricing";

const EMPTY_FILTERS = {
  q: "",
  category: "",
  form: "",
  warehouseId: "",
  priceMin: "",
  priceMax: "",
  availability: "",
  requiresPrescription: "",
  sort: "name",
};

export function MedicinesScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const { service, refreshCart } = usePharmacist();
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, q: params.get("q") ?? "" });

  useEffect(() => {
    const q = params.get("q");
    if (q === null) return undefined;
    // Deferred: React Compiler disallows synchronous setState in an effect body.
    const id = window.setTimeout(() => setFilters((f) => (f.q === q ? f : { ...f, q })), 0);
    return () => window.clearTimeout(id);
  }, [params]);

  const options = useAsyncData(() => service.getFilterOptions(), "filter-options");
  const results = useAsyncData(() => service.searchMedicines(filters), JSON.stringify(filters));
  const set = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

  async function submit(event) {
    event.preventDefault();
    router.replace(`/pharmacist/medicines?q=${encodeURIComponent(filters.q)}`);
    if (filters.q.trim()) await service.addRecentSearch(filters.q.trim());
    results.reload();
  }

  async function addBest(medicine) {
    const offer = medicine.offers
      .filter((o) => o.availability !== "out_of_stock" && o.warehouse?.isActive !== false)
      .sort((a, b) => a.effectivePrice - b.effectivePrice)[0];
    if (!offer) return toast.error("لا توجد عروض متاحة لهذا الدواء.");
    try {
      await service.addToCart(offer.id, Math.max(1, offer.minimumOrderQuantity));
      await refreshCart();
      toast.success(`أُضيف ${medicine.nameAr} من ${offer.warehouse?.nameAr} إلى سلة التوريد.`);
    } catch (err) {
      toast.error(err?.message ?? "تعذّر إضافة الصنف.");
    }
  }

  const activeCount = Object.entries(filters).filter(([k, v]) => k !== "sort" && v !== "").length;

  return (
    <>
      <PhPageHead
        title="البحث في كتالوج المخازن"
        subtitle="ابحث بالاسم التجاري أو العربي أو المادة الفعالة، ثم قارن عروض المخازن قبل إنشاء الطلب."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "بحث الأدوية" }]}
        action={
          <PhButton as="link" href="/pharmacist/compare" variant="outline" size="sm">
            مقارنة الأسعار
          </PhButton>
        }
      />

      <PhPanel title="مرشّحات البحث" subtitle="تُطبَّق على البيانات التجريبية مباشرة">
        <form onSubmit={submit} className="space-y-3 p-4">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <PhField label="اسم الدواء أو المادة الفعالة">
              <PhInput
                value={filters.q}
                onChange={(e) => set("q", e.target.value)}
                placeholder="مثال: بنادول أو Paracetamol"
                aria-label="بحث بالاسم أو المادة الفعالة"
              />
            </PhField>
            <PhField label="الفئة">
              <PhSelect value={filters.category} onChange={(e) => set("category", e.target.value)}>
                <option value="">كل الفئات</option>
                {options.data?.categories?.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </PhSelect>
            </PhField>
            <PhField label="الشكل الدوائي">
              <PhSelect value={filters.form} onChange={(e) => set("form", e.target.value)}>
                <option value="">كل الأشكال</option>
                {options.data?.dosageForms?.map((f) => <option key={f} value={f}>{f}</option>)}
              </PhSelect>
            </PhField>
            <PhField label="المخزن">
              <PhSelect value={filters.warehouseId} onChange={(e) => set("warehouseId", e.target.value)}>
                <option value="">كل المخازن</option>
                {options.data?.warehouses?.map((w) => <option key={w.id} value={w.id}>{w.nameAr}</option>)}
              </PhSelect>
            </PhField>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <PhField label="أقل سعر">
              <PhInput type="number" min="0" value={filters.priceMin} onChange={(e) => set("priceMin", e.target.value)} placeholder="0" />
            </PhField>
            <PhField label="أعلى سعر">
              <PhInput type="number" min="0" value={filters.priceMax} onChange={(e) => set("priceMax", e.target.value)} placeholder="دون حد" />
            </PhField>
            <PhField label="التوفر">
              <PhSelect value={filters.availability} onChange={(e) => set("availability", e.target.value)}>
                <option value="">كل الحالات</option>
                <option value="in_stock">متوفر</option>
                <option value="low_stock">كمية محدودة</option>
                <option value="out_of_stock">غير متوفر</option>
              </PhSelect>
            </PhField>
            <PhField label="الروشتة">
              <PhSelect value={filters.requiresPrescription} onChange={(e) => set("requiresPrescription", e.target.value)}>
                <option value="">كل الأدوية</option>
                <option value="true">يحتاج روشتة</option>
                <option value="false">لا يحتاج روشتة</option>
              </PhSelect>
            </PhField>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <PhField label="الترتيب" className="w-48">
              <PhSelect value={filters.sort} onChange={(e) => set("sort", e.target.value)}>
                <option value="name">الاسم</option>
                <option value="price">السعر الأقل</option>
                <option value="discount">أعلى خصم</option>
                <option value="quantity">أعلى كمية متاحة</option>
              </PhSelect>
            </PhField>
            <PhButton type="submit" className="min-w-32"><Search className="size-4" /> بحث</PhButton>
            <button
              type="button"
              onClick={() => setFilters({ ...EMPTY_FILTERS })}
              className="flex h-10 items-center gap-1.5 rounded border px-3 text-xs font-semibold text-muted-foreground hover:bg-muted"
            >
              <RotateCcw className="size-3.5" /> مسح المرشّحات {activeCount > 0 ? `(${activeCount})` : ""}
            </button>
          </div>
        </form>
      </PhPanel>

      <div className="mt-5">
        <PhPanel
          title="النتائج"
          subtitle={results.data ? `${formatCount(results.data.length)} دواءً مطابقًا` : "جاري البحث في البيانات التجريبية"}
        >
          {results.loading ? (
            <PhRowsSkeleton rows={5} />
          ) : results.error ? (
            <PhEmpty title="تعذّر البحث" body={results.error} action={<PhButton onClick={results.reload}>إعادة المحاولة</PhButton>} />
          ) : results.data?.length === 0 ? (
            <PhEmpty
              title="لا توجد نتائج مطابقة"
              body="جرّب توسيع البحث أو احذف بعض المرشّحات. الكتالوج تجريبي ومحدود."
              action={<PhButton variant="outline" onClick={() => setFilters({ ...EMPTY_FILTERS })}><X className="size-3.5" /> مسح المرشّحات</PhButton>}
            />
          ) : (
            <PhTable
              headers={["الدواء", "المادة الفعالة", "التركيز / الشكل", "الفئة", "أفضل سعر", "أعلى خصم", "الكمية", "إجراءات"]}
            >
              {results.data?.map((m) => (
                <tr key={m.id} className="hover:bg-muted/40">
                  <td className="px-3 py-3">
                    <Link href={`/pharmacist/medicines/${m.id}`} className="font-bold text-navy hover:underline">{m.nameAr}</Link>
                    <span dir="ltr" className="mt-0.5 block text-end text-[11px] text-muted-foreground">{m.name}</span>
                    <span className="mt-1 flex flex-wrap gap-1">
                      {m.requiresPrescription && <PhBadge tone="blue">روشتة</PhBadge>}
                      {!m.anyAvailable && <PhBadge tone="error">لا عروض متاحة</PhBadge>}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">العبوة: {m.packSize}</span>
                  </td>
                  <td className="px-3 py-3 text-muted-foreground">{m.activeIngredient}</td>
                  <td className="px-3 py-3"><span className="tabular">{m.strength}</span><span className="block text-[11px] text-muted-foreground">{m.form}</span></td>
                  <td className="px-3 py-3 text-[11px]">{m.categoryLabel}</td>
                  <td className="px-3 py-3"><PhMoney value={m.bestPrice} strong /></td>
                  <td className="px-3 py-3">{m.bestDiscount ? <PhBadge tone="teal">{m.bestDiscount}%</PhBadge> : "—"}</td>
                  <td className="tabular px-3 py-3">{formatCount(m.maxQuantity)}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-1">
                      <Link href={`/pharmacist/medicines/${m.id}`} className="rounded border px-2 py-1 text-[11px] font-semibold text-brand-blue hover:bg-soft-blue">العروض</Link>
                      <button
                        type="button"
                        onClick={() => addBest(m)}
                        disabled={!m.anyAvailable}
                        className="inline-flex items-center gap-1 rounded bg-teal px-2 py-1 text-[11px] font-semibold text-primary-foreground disabled:opacity-40"
                      >
                        <ShoppingCart className="size-3" /> إضافة
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </PhTable>
          )}
        </PhPanel>
      </div>

      <p className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
        <Filter className="size-3.5" /> الأسعار والكميات تجريبية ولا تمثل عروضًا حقيقية.
      </p>
    </>
  );
}
