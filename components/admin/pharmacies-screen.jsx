"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, RefreshCw, Store, Map, List, MapPin } from "lucide-react";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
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
  ["active", "نشطة"],
  ["pending", "قيد الانتظار"],
  ["suspended", "معلّقة"],
];

export function AdminPharmaciesScreen() {
  const { service } = useAdmin();
  const { tr } = useDashboardLocale();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState("list"); // "list" | "map"
  const [selectedPharmacyId, setSelectedPharmacyId] = useState(null);
  
  const { data, loading, error, reload } = useAsyncData(
    () => service.getPharmacies({ q, status, page }),
    `admin-pharmacies-${q}-${status}-${page}`,
  );

  const handlePharmacyClick = (pharmacy) => {
    setSelectedPharmacyId(pharmacy?.id || null);
  };

  return (
    <>
      <DashPageHead
        title={tr("الصيدليات", "Pharmacies")}
        subtitle={tr(
          "متابعة اعتماد الصيدليات التجريبية وربطها بالحسابات. تغيير الحالة إجراء إداري مسجل ولا يوقف جلسة الصيدلي التجريبية.",
          "Review demo pharmacy approval and linked accounts. Status changes are audited and do not terminate the pharmacist demo session.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("الصيدليات", "Pharmacies") }]}
        action={<DashButton type="button" variant="outline" size="sm" onClick={reload}><RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>}
      />

      {data && (
        <StatusChips
          counts={data.counts}
          value={status}
          onChange={(next) => { setStatus(next); setPage(1); }}
          options={STATUS_OPTIONS}
          totalLabel={tr("الكل", "All")}
        />
      )}

      <DashPanel className="mb-4" title={tr("بحث وفلترة", "Search & filters")}>
        <div className="grid gap-3 p-4 sm:grid-cols-[1fr_220px]">
          <DashField label={tr("بحث", "Search")}>
            <SearchInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={tr("الاسم أو المنطقة أو الترخيص", "Name, area, or licence")} />
          </DashField>
          <div className="flex items-end">
            <DashButton type="button" variant="outline" className="w-full" onClick={() => { setQ(""); setStatus(""); setPage(1); }}>
              {tr("مسح الفلاتر", "Clear filters")}
            </DashButton>
          </div>
        </div>
      </DashPanel>

      {error && (
        <DashEmpty
          title={tr("تعذّر تحميل الصيدليات", "Pharmacies could not be loaded")}
          body={error}
          action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
        />
      )}

      {!error && (
        <DashPanel title={tr("الصيدليات", "Pharmacies")} subtitle={data ? tr(`${data.total} صيدلية مطابقة`, `${data.total} matching pharmacies`) : undefined}>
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
                <DashRowsSkeleton rows={8} />
              ) : !data?.items?.length ? (
                <DashEmpty className="border-0" title={tr("لا توجد صيدليات مطابقة", "No matching pharmacies")} body={tr("غيّر البحث أو الحالة.", "Change the search or status.")} />
              ) : (
                <>
                  <DashTable headers={[tr("الصيدلية", "Pharmacy"), tr("المنطقة", "Area"), tr("المستخدمون", "Users"), tr("طلبات المرضى", "Patient orders"), tr("طلبات التوريد", "Supply orders"), tr("الحالة", "Status"), ""]} minWidth={980}>
                    {data.items.map((pharmacy) => (
                      <tr key={pharmacy.id} className="hover:bg-muted/30">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <span className="grid size-7 shrink-0 place-items-center rounded bg-soft-teal text-accent-foreground"><Store className="size-3.5" /></span>
                            <div>
                              <Link href={`/admin/pharmacies/${pharmacy.id}`} className="font-bold text-navy hover:text-brand-blue">{pharmacy.name}</Link>
                              <span className="block font-brand text-[9px] text-muted-foreground">{pharmacy.licenseNumber}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-[11px] text-muted-foreground">{pharmacy.area}</td>
                        <td className="tabular px-3 py-3">{pharmacy.usersCount}</td>
                        <td className="tabular px-3 py-3">{pharmacy.patientOrders}</td>
                        <td className="tabular px-3 py-3">{pharmacy.supplyOrders}</td>
                        <td className="px-3 py-3"><EntityStatus status={pharmacy.status} /></td>
                        <td className="px-3 py-3 text-end">
                          <Link href={`/admin/pharmacies/${pharmacy.id}`} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue hover:underline"><Eye className="size-3" /> {tr("التفاصيل", "Details")}</Link>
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
                  selectedLocationId={selectedPharmacyId}
                  onLocationClick={handlePharmacyClick}
                  height="100%"
                  locationType="pharmacy"
                  interactive={true}
                />
              </div>
              
              {selectedPharmacyId && data?.items && (
                <div className="mt-4 p-4 bg-card border border-border rounded-xl">
                  {(() => {
                    const pharmacy = data.items.find(p => String(p.id) === String(selectedPharmacyId));
                    if (!pharmacy) return null;
                    return (
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal/10 text-teal">
                            <Store className="size-6" />
                          </span>
                          <div>
                            <h4 className="font-bold text-navy">{pharmacy.name}</h4>
                            <p className="text-sm text-muted-foreground">{pharmacy.area}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <DashButton variant="outline" asChild>
                            <Link href={`/admin/pharmacies/${pharmacy.id}`}>{tr("عرض التفاصيل", "View Details")}</Link>
                          </DashButton>
                          <DashButton variant="primary" asChild>
                            <a href={`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`} target="_blank" rel="noopener noreferrer">
                              <MapPin className="size-3.5 me-1" />
                              {tr("الاتجاهات", "Directions")}
                            </a>
                          </DashButton>
                          <DashButton variant="ghost" onClick={() => setSelectedPharmacyId(null)}>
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
          "لا توجد عملية حذف أو تغيير مالك في هذا العرض. أسماء الصيدليات وأرقام التراخيص وهمية.",
          "No delete or ownership transfer in this demo. Pharmacy names and licence numbers are fictional.",
        )}
      </p>
    </>
  );
}
