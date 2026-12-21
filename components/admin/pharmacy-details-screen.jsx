"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ClipboardList, PackageCheck, ShieldCheck, Users, Map, MapPin, Navigation, List, Store } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashStatus,
  DashTable,
} from "@/components/dashboard/ui";
import { ACTION_LABEL, EntityStatus, ROLE_LABEL, StatusChangeForm } from "./shared";
import { LocationMap, LocationMapSkeleton } from "@/components/shared/LocationMap";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";

export function AdminPharmacyDetailsScreen() {
  const { id } = useParams();
  const { service } = useAdmin();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getPharmacy(id), `admin-pharmacy-${id}`);
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState("details"); // "details" | "map"

  async function changeStatus(status) {
    setBusy(true);
    try {
      await service.updatePharmacyStatus(data.pharmacy.id, status);
      toast.success(tr("حُدّثت حالة الصيدلية التجريبية.", "Demo pharmacy status updated."));
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر تغيير الحالة.", "Status could not be changed."));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <>
        <DashPageHead title={tr("تفاصيل الصيدلية", "Pharmacy details")} />
        <DashPanel><DashRowsSkeleton rows={7} /></DashPanel>
      </>
    );
  }

  if (error || !data) {
    return (
      <DashEmpty
        title={tr("الصيدلية غير موجودة", "Pharmacy not found")}
        body={error ?? tr("ربما المعرّف غير صحيح.", "The id may be invalid.")}
        action={<DashButton as="link" href="/admin/pharmacies">{tr("كل الصيدليات", "All pharmacies")}</DashButton>}
      />
    );
  }

  const pharmacy = data.pharmacy;

  return (
    <>
      <DashPageHead
        title={pharmacy.name}
        subtitle={`${pharmacy.area} · ${pharmacy.licenseNumber}`}
        breadcrumbs={[
          { label: tr("الإدارة", "Admin") },
          { label: tr("الصيدليات", "Pharmacies"), href: "/admin/pharmacies" },
          { label: tr("التفاصيل", "Details") },
        ]}
        action={<Link href="/admin/pharmacies" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> {tr("رجوع", "Back")}</Link>}
      />

      <div className="grid min-w-0 gap-5 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="border bg-card p-4"><p className="text-[10px] text-muted-foreground">{tr("طلبات المرضى", "Patient orders")}</p><p className="tabular mt-1 text-xl font-bold text-navy">{data.stats.patientOrders}</p></div>
            <div className="border bg-card p-4"><p className="text-[10px] text-muted-foreground">{tr("طلبات التوريد", "Supply orders")}</p><p className="tabular mt-1 text-xl font-bold text-navy">{data.stats.supplyOrders}</p></div>
            <div className="border bg-card p-4"><p className="text-[10px] text-muted-foreground">{tr("القيمة الإجمالية", "Total value")}</p><p className="mt-1 text-sm font-bold text-navy">{formatMoney(data.stats.value)}</p></div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="details">
                <List className="size-4 me-2" />
                {tr("التفاصيل", "Details")}
              </TabsTrigger>
              <TabsTrigger value="map">
                <Map className="size-4 me-2" />
                {tr("الخريطة", "Map")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="mt-4 space-y-5">
              <DashPanel title={tr("بيانات الصيدلية", "Pharmacy details")}>
                <dl className="grid text-xs sm:grid-cols-2">
                  <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("المعرّف", "ID")}</dt><dd className="mt-0.5 font-brand text-[11px] text-navy">{pharmacy.id}</dd></div>
                  <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("الترخيص", "Licence")}</dt><dd className="mt-0.5 font-brand text-[11px] text-navy">{pharmacy.licenseNumber}</dd></div>
                  <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("المالك", "Owner")}</dt><dd className="mt-0.5 font-semibold text-navy">{pharmacy.ownerName}</dd></div>
                  <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("مدير الصيدلية", "Manager")}</dt><dd className="mt-0.5 text-navy">{pharmacy.managerName || "—"}</dd></div>
                  <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("الهاتف", "Phone")}</dt><dd className="mt-0.5 font-brand text-[11px]" dir="ltr">{pharmacy.phone}</dd></div>
                  <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("البريد", "Email")}</dt><dd className="mt-0.5 text-[11px]" dir="ltr">{pharmacy.email}</dd></div>
                  <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("ساعات العمل", "Hours")}</dt><dd className="mt-0.5 text-navy">{pharmacy.hours}</dd></div>
                  <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("تاريخ الإضافة", "Created")}</dt><dd className="mt-0.5 text-navy">{formatDate(pharmacy.createdAt)}</dd></div>
                  {pharmacy.latitude && pharmacy.longitude && (
                    <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("الإحداثيات", "Coordinates")}</dt><dd className="mt-0.5 font-brand text-[11px]" dir="ltr">{pharmacy.latitude.toFixed(6)}, {pharmacy.longitude.toFixed(6)}</dd></div>
                  )}
                </dl>
              </DashPanel>

              <DashPanel title={tr("الحسابات المرتبطة", "Linked accounts")}>
                {data.users.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد حسابات مرتبطة بهذه الصيدلية.", "No accounts are linked to this pharmacy.")}</p>
                ) : (
                  <ul className="divide-y">
                    {data.users.map((user) => (
                      <li key={user.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                        <span className="grid size-7 place-items-center rounded-full bg-muted text-muted-foreground"><Users className="size-3.5" /></span>
                        <div className="min-w-0 flex-1">
                          <Link href={`/admin/users/${user.id}`} className="text-xs font-bold text-navy hover:text-brand-blue">{user.name}</Link>
                          <p className="text-[10px] text-muted-foreground" dir="ltr">{user.email}</p>
                        </div>
                        <DashBadge tone="muted">{ROLE_LABEL[user.role]}</DashBadge>
                        <EntityStatus status={user.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </DashPanel>

              <DashPanel title={tr("طلبات المرضى", "Patient orders")} subtitle={tr("مستودع طلبات المرضى المستقل — قراءة فقط.", "Independent patient-order repository — read-only.")}>
                {data.orders.patient.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات مرضى.", "No patient orders.")}</p>
                ) : (
                  <DashTable headers={[tr("الطلب", "Order"), tr("الحالة", "Status"), tr("المريض", "Patient"), tr("القيمة", "Value"), tr("التاريخ", "Date")]} minWidth={620}>
                    {data.orders.patient.slice(0, 10).map((order) => (
                      <tr key={order.id}>
                        <td className="px-3 py-2.5 font-bold text-navy">{order.orderNumber}</td>
                        <td className="px-3 py-2.5"><DashStatus status={order.status} label={order.statusLabel} /></td>
                        <td className="px-3 py-2.5 text-[11px]">{order.patient?.name}</td>
                        <td className="px-3 py-2.5">{formatMoney(order.total)}</td>
                        <td className="px-3 py-2.5 text-[10px] text-muted-foreground">{formatDate(order.createdAt)}</td>
                      </tr>
                    ))}
                  </DashTable>
                )}
              </DashPanel>

              <DashPanel title={tr("طلبات التوريد", "Supply orders")} subtitle={tr("نموذج طلب الشراء الحالي — قراءة فقط.", "Existing purchase-order model — read-only.")}>
                {data.orders.supply.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات توريد.", "No supply orders.")}</p>
                ) : (
                  <DashTable headers={[tr("الطلب", "Order"), tr("المخزن", "Warehouse"), tr("الحالة", "Status"), tr("القيمة", "Value"), tr("التاريخ", "Date")]} minWidth={680}>
                    {data.orders.supply.slice(0, 10).map((order) => (
                      <tr key={order.id}>
                        <td className="px-3 py-2.5 font-bold text-navy">{order.orderNumber}</td>
                        <td className="px-3 py-2.5 text-[11px]">{order.warehouse?.name}</td>
                        <td className="px-3 py-2.5"><DashStatus status={order.status} label={order.statusLabel} /></td>
                        <td className="px-3 py-2.5">{formatMoney(order.total)}</td>
                        <td className="px-3 py-2.5 text-[10px] text-muted-foreground">{formatDate(order.createdAt)}</td>
                      </tr>
                    ))}
                  </DashTable>
                )}
              </DashPanel>

              {data.activity.length > 0 && (
                <DashPanel title={tr("نشاط الصيدلية", "Pharmacy activity")}>
                  <ul className="divide-y">
                    {data.activity.map((entry) => (
                      <li key={entry.id} className="flex items-start justify-between gap-3 px-4 py-3">
                        <div><p className="text-xs font-bold text-navy">{ACTION_LABEL[entry.action] ?? entry.actionLabel}</p><p className="mt-0.5 text-[11px] text-muted-foreground">{entry.detail}</p></div>
                        <span className="shrink-0 text-[10px] text-muted-foreground">{formatDate(entry.at)}</span>
                      </li>
                    ))}
                  </ul>
                </DashPanel>
              )}
            </TabsContent>

            <TabsContent value="map" className="mt-4">
              <div className="h-[500px]">
                <LocationMap
                  locations={[pharmacy]}
                  selectedLocationId={pharmacy.id}
                  height="100%"
                  locationType="pharmacy"
                  interactive={true}
                />
              </div>
              
              <div className="mt-4 p-4 bg-card border border-border rounded-xl">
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
                    <DashButton variant="primary" asChild>
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`} target="_blank" rel="noopener noreferrer">
                        <Navigation className="size-3.5 me-1" />
                        {tr("الاتجاهات", "Directions")}
                      </a>
                    </DashButton>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="min-w-0 space-y-5">
          <DashPanel title={tr("اعتماد الصيدلية", "Pharmacy approval")}>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-navy">{tr("الحالة الحالية", "Current status")}</span><EntityStatus status={pharmacy.status} /></div>
              <StatusChangeForm current={pharmacy.status} options={["active", "pending", "suspended"]} onChange={changeStatus} busy={busy} />
              <p className="text-[10px] leading-5 text-muted-foreground">
                {tr(
                  "الحالة بيانات إدارية تجريبية؛ لا توقف جلسة الصيدلي ولا تمنع الطلبات داخل البوابة في هذه النسخة.",
                  "Status is demo administrative data; it neither ends the pharmacist session nor blocks portal orders in this version.",
                )}
              </p>
            </div>
          </DashPanel>

          <DashPanel title={tr("ملاحظات المراقبة", "Monitoring notes")}>
            <div className="space-y-3 p-4 text-[11px] leading-5 text-muted-foreground">
              <p className="flex items-start gap-2"><ClipboardList className="mt-0.5 size-4 shrink-0" />{tr("طلبات المرضى تُقرأ من مستودعها المستقل ولا تُدمج مع طلبات التوريد.", "Patient orders are read from their own repository and never merged with supply orders.")}</p>
              <p className="flex items-start gap-2"><PackageCheck className="mt-0.5 size-4 shrink-0" />{tr("طلبات التوريد هي نفس طلبات الصيدلي للمخازن.", "Supply orders are the pharmacist's warehouse purchase orders.")}</p>
              <p className="flex items-start gap-2"><ShieldCheck className="mt-0.5 size-4 shrink-0" />{tr("كل تغيير حالة يسجل في سجل النشاط.", "Every status change is recorded in the activity log.")}</p>
            </div>
          </DashPanel>

          <DashNotice tone="warning">{tr("لا حذف ولا تغيير مالك في هذا العرض. البيانات وهمية.", "No delete or ownership changes in this demo. Data is fictional.")}</DashNotice>
        </aside>
      </div>
    </>
  );
}
