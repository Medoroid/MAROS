"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, Search, Map, List, MapPin, Navigation } from "lucide-react";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount } from "@/lib/pharmacist/utils/pricing";
import { PhBadge, PhButton, PhEmpty, PhField, PhInput, PhPageHead, PhPanel, PhRowsSkeleton, PhSelect, PhTable } from "./ui";
import { LocationMap, LocationMapSkeleton } from "@/components/shared/LocationMap";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";

export function WarehousesScreen() {
  const { service } = usePharmacist();
  const [filters, setFilters] = useState({ q: "", area: "", isActive: "" });
  const [activeTab, setActiveTab] = useState("list"); // "list" | "map"
  const [selectedWarehouseId, setSelectedWarehouseId] = useState(null);
  const { data, loading, error, reload } = useAsyncData(() => service.getWarehouses(filters), JSON.stringify(filters));
  const areas = data ? [...new Set(data.map((w) => w.area))].sort((a, b) => a.localeCompare(b, "ar")) : [];

  const handleWarehouseClick = (warehouse) => {
    setSelectedWarehouseId(warehouse?.id || null);
  };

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
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="list">
                <List className="size-4 me-2" />
                قائمة
              </TabsTrigger>
              <TabsTrigger value="map">
                <Map className="size-4 me-2" />
                خريطة
              </TabsTrigger>
            </TabsList>

            <TabsContent value="list" className="mt-4">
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
            </TabsContent>

            <TabsContent value="map" className="mt-4">
              <div className="h-[600px]">
                <LocationMap
                  locations={data || []}
                  selectedLocationId={selectedWarehouseId}
                  onLocationClick={handleWarehouseClick}
                  height="100%"
                  locationType="warehouse"
                  interactive={true}
                />
              </div>
              
              {selectedWarehouseId && data && (
                <div className="mt-4 p-4 bg-card border border-border rounded-xl">
                  {(() => {
                    const warehouse = data.find(w => String(w.id) === String(selectedWarehouseId));
                    if (!warehouse) return null;
                    return (
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-blue/10 text-brand-blue">
                            <Building2 className="size-6" />
                          </span>
                          <div>
                            <h4 className="font-bold text-navy">{warehouse.nameAr}</h4>
                            <p className="text-sm text-muted-foreground">{warehouse.area}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <PhButton variant="outline" asChild>
                            <Link href={`/pharmacist/warehouses/${warehouse.id}`}>التفاصيل</Link>
                          </PhButton>
                          <PhButton variant="primary" asChild>
                            <a href={`https://www.google.com/maps/dir/?api=1&destination=${warehouse.latitude},${warehouse.longitude}`} target="_blank" rel="noopener noreferrer">
                              <MapPin className="size-3.5 me-1" />
                              الاتجاهات
                            </a>
                          </PhButton>
                          <PhButton variant="ghost" onClick={() => setSelectedWarehouseId(null)}>
                            إغلاق
                          </PhButton>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </PhTabsContent>
          </PhTabs>
        </PhPanel>
      </div>
    </>
  );
}
