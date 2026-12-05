"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, Search } from "lucide-react";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount } from "@/lib/pharmacist/utils/pricing";
import { PhBadge, PhButton, PhEmpty, PhField, PhInput, PhPageHead, PhPanel, PhRowsSkeleton, PhSelect, PhTable } from "./ui";

export function WarehousesScreen() {
  const { service } = usePharmacist();
  const [filters, setFilters] = useState({ q: "", area: "", isActive: "" });
  const { data, loading, error, reload } = useAsyncData(() => service.getWarehouses(filters), JSON.stringify(filters));
  const areas = data ? [...new Set(data.map((w) => w.area))].sort((a, b) => a.localeCompare(b, "ar")) : [];

  return (
    <>
      <PhPageHead
        title="دليل المخازن"
        subtitle="جهات التوريد في البيانات التجريبية — أسماء وعناوين وهمية بالكامل."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "المخازن" }]}
      />

      <PhPanel title="بحث في الدليل">
        <div className="grid gap-3 p-4 md:grid-cols-3">
          <PhField label="اسم المخزن أو المنطقة">
            <PhInput value={filters.q} onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))} placeholder="مثال: النور أو الجيزة" />
          </PhField>
          <PhField label="المنطقة">
            <PhSelect value={filters.area} onChange={(e) => setFilters((f) => ({ ...f, area: e.target.value }))}>
              <option value="">كل المناطق</option>
              {areas.map((a) => <option key={a} value={a}>{a}</option>)}
            </PhSelect>
          </PhField>
          <PhField label="الحالة">
            <PhSelect value={filters.isActive} onChange={(e) => setFilters((f) => ({ ...f, isActive: e.target.value }))}>
              <option value="">كل المخازن</option>
              <option value="true">نشط</option>
              <option value="false">غير نشط</option>
            </PhSelect>
          </PhField>
        </div>
      </PhPanel>

      <div className="mt-5">
        <PhPanel title={`المخازن (${formatCount(data?.length ?? 0)})`}>
          {loading ? (
            <PhRowsSkeleton rows={5} />
          ) : error ? (
            <PhEmpty title="تعذّر تحميل الدليل" body={error} action={<PhButton onClick={reload}>إعادة المحاولة</PhButton>} />
          ) : data?.length === 0 ? (
            <PhEmpty title="لا توجد مخازن مطابقة" body="جرّب توسيع البحث أو امسح عوامل التصفية." action={<PhButton variant="outline" onClick={() => setFilters({ q: "", area: "", isActive: "" })}><Search className="size-3.5" /> مسح البحث</PhButton>} />
          ) : (
            <PhTable headers={["المخزن", "المنطقة", "الهاتف", "البريد", "الأدوية", "عروض متاحة", "الحالة", ""]}>
              {data?.map((w) => (
                <tr key={w.id} className="hover:bg-muted/40">
                  <td className="px-3 py-3">
                    <span className="block font-bold text-navy">{w.nameAr}</span>
                    <span dir="ltr" className="block text-end text-[11px] text-muted-foreground">{w.name}</span>
                  </td>
                  <td className="px-3 py-3 text-xs">{w.area}</td>
                  <td dir="ltr" className="tabular px-3 py-3 text-start text-[11px]">{w.phone}</td>
                  <td dir="ltr" className="px-3 py-3 text-start text-[11px] text-muted-foreground">{w.email}</td>
                  <td className="tabular px-3 py-3">{formatCount(w.medicineCount)}</td>
                  <td className="tabular px-3 py-3">{formatCount(w.availableOffers)}</td>
                  <td className="px-3 py-3">{w.isActive ? <PhBadge tone="teal">نشط</PhBadge> : <PhBadge tone="muted">غير نشط</PhBadge>}</td>
                  <td className="px-3 py-3"><Link href={`/pharmacist/warehouses/${w.id}`} className="flex items-center gap-1 text-xs font-bold text-brand-blue hover:underline"><Building2 className="size-3.5" /> التفاصيل</Link></td>
                </tr>
              ))}
            </PhTable>
          )}
        </PhPanel>
      </div>
    </>
  );
}
