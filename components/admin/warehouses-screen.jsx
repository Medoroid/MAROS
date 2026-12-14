"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, RefreshCw, Warehouse, Map, List, MapPin, Navigation } from "lucide-react";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashButton,
  DashEmpty,
  DashField,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashTable,
  SearchInput,
} from "@/components/dashboard/ui";
import { AdminPagination, EntityStatus, StatusChips } from "./shared";
import { LocationMap, LocationMapSkeleton } from "@/components/shared/LocationMap";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";

const STATUS_OPTIONS = [
  ["active", "نشط"],
  ["pending", "قيد الانتظار"],
  ["suspended", "معلّق"],
];

export function AdminWarehousesScreen() {
  const { service } = useAdmin();
  const { tr } = useDashboardLocale();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState("list"); // "list" | "map"
  const [selectedWarehouseId, setSelectedWarehouseId] = useState(null);
  
  const { data, loading, error, reload } = useAsyncData(
    () => service.getWarehouses({ q, status, page }),
    `admin-warehouses-${q}-${status}-${page}`,
  );

  const handleWarehouseClick = (warehouse) => {
    setSelectedWarehouseId(warehouse?.id || null);
  };

  return (
    <>
      <DashPageHead
        title={tr("المخازن", "Warehouses")}
        subtitle={tr(
          "متابعة اعتماد مخازن التوريد وربطها بطلبات الشراء. الإدارة تراقب الطلبات والمخزون ولا تعدّلهما.",
          "Review supply-warehouse approval and links to purchase orders. Admin monitors orders and stock but never modifies them.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("المخازن", "Warehouses") }]}
        action={<DashButton type="button" variant="outline" size="sm" onClick={reload}><RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>}
      />

      {data && (
        <StatusChips counts={data.counts} value={status} onChange={(next) => { setStatus(next); setPage(1); }} options={STATUS_OPTIONS} totalLabel={tr("الكل", "All")} />
      )}

      <DashPanel className="mb-4" title={tr("بحث وفلترة", "Search & filters")}>
        <div className="grid gap-3 p-4 sm:grid-cols-[1fr_220px]">
          <DashField label={tr("بحث", "Search")}>
            <SearchInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={tr("الاسم أو المنطقة أو الترخيص", "Name, area, or licence")} />
          </DashField>
          <div className="flex items-end">
            <DashButton type="button" variant="outline" className="w-full" onClick={() => { setQ(""); setStatus(""); setPage(1); }}>{tr("مسح الفلاتر", "Clear filters")}</DashButton>
          </div>
        </div>
      </DashPanel>

      {error && <DashEmpty title={tr("تعذّر تحميل المخازن", "Warehouses could not be loaded")} body={error} action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>} />}

      {!error && (
        <DashPanel title={tr("المخازن", "Warehouses")} subtitle={data ? tr(`${data.total} مخزنًا مطابقًا`, `${data.total} matching warehouses`) : undefined}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="list">
                <List className="size-4 me-2" />
                {tr("قائمة", "List")}
              </TabsTrigger>
              <TabsTrigger value="map">
                <Map className="size-4 me-2" />
                {tr("خريطة", "Map")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="list" className="mt-4">
              {loading ? (
                <DashRowsSkeleton rows={7} />
              ) : !data?.items?.length ? (
                <DashEmpty className="border-0" title={tr("لا توجد مخازن مطابقة", "No matching warehouses")} body={tr("غيّر البحث أو الحالة.", "Change the search or status.")} />
              ) : (
                <>
                  <DashTable headers={[tr("المخزن", "Warehouse"), tr("المنطقة", "Area"), tr("المستخدمون", "Users"), tr("طلبات التوريد", "Supply orders"), tr("قيمة الطلبات", "Order value"), tr("الحالة", "Status"), ""]} minWidth={980}>
                    {data.items.map((warehouse) => (
                      <tr key={warehouse.id} className="hover:bg-muted/30">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span className="grid size-7 shrink-0 place-items-center rounded bg-soft-blue text-brand-blue"><Warehouse className="size-3.5" /></span>
                            <div>
                              <Link href={`/admin/warehouses/${warehouse.id}`} className="font-bold text-navy hover:text-brand-blue">{warehouse.nameAr}</Link>
                              <span className="block text-[9px] text-muted-foreground" dir="ltr">{warehouse.name} · {warehouse.licenseNumber}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-[11px] text-muted-foreground">{warehouse.area}</td>
                        <td className="tabular px-3 py-3">{warehouse.usersCount}</td>
                        <td className="tabular px-3 py-3">{warehouse.supplyOrders}</td>
                        <td className="px-3 py-3">{formatMoney(warehouse.supplyOrderValue)}</td>
                        <td className="px-3 py-3"><EntityStatus status={warehouse.status} /></td>
                        <td className="px-3 py-3 text-end">
                          <Link href={`/admin/warehouses/${warehouse.id}`} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue hover:underline"><Eye className="size-3" /> {tr("التفاصيل", "Details")}</Link>
                        </td>
                      </tr>
                    ))}
                  </DashTable>
                  <AdminPagination data={data} onPage={setPage} />
                </>
              )}
            </TabsContent>

            <TabsContent value="map" className="mt-4">
              <div className="h-[600px]">
                <LocationMap
                  locations={data?.items || []}
                  selectedLocationId={selectedWarehouseId}
                  onLocationClick={handleWarehouseClick}
                  height="100%"
                  locationType="warehouse"
                  interactive={true}
                />
              </div>
              
              {selectedWarehouseId && data?.items && (
                <div className="mt-4 p-4 bg-card border border-border rounded-xl">
                  {(() => {
                    const warehouse = data.items.find(w => String(w.id) === String(selectedWarehouseId));
                    if (!warehouse) return null;
                    return (
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-blue/10 text-brand-blue">
                            <Warehouse className="size-6" />
                          </span>
                          <div>
                            <h4 className="font-bold text-navy">{warehouse.nameAr}</h4>
                            <p className="text-sm text-muted-foreground">{warehouse.area}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <DashButton variant="outline" asChild>
                            <Link href={`/admin/warehouses/${warehouse.id}`}>{tr("عرض التفاصيل", "View Details")}</Link>
                          </DashButton>
                          <DashButton variant="primary" asChild>
                            <a href={`https://www.google.com/maps/dir/?api=1&destination=${warehouse.latitude},${warehouse.longitude}`} target="_blank" rel="noopener noreferrer">
                              <MapPin className="size-3.5 me-1" />
                              {tr("الاتجاهات", "Directions")}
                            </a>
                          </DashButton>
                          <DashButton variant="ghost" onClick={() => setSelectedWarehouseId(null)}>
                            {tr("إغلاق", "Close")}
                          </DashButton>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </DashPanel>
      )}

      <p className="mt-4 text-[10px] text-muted-foreground">
        {tr(
          "طلبات التوريد تُقرأ من نموذج الصيدلي نفسه. لا توجد صلاحية إدارية لتعديل المخزون أو قرارات المخزن.",
          "Supply orders are read from the pharmacist model itself. Admin has no permission to edit stock or warehouse decisions.",
        )}
      </p>
    </>
  );
}
