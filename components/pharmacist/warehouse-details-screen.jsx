"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ShoppingCart, Map, List, MapPin, Navigation, Building2 } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { PhBadge, PhButton, PhEmpty, PhInput, PhMoney, PhNotice, PhPageHead, PhPanel, PhRowsSkeleton, PhStockBadge, PhTable } from "./ui";
import { formatCount, formatDate } from "@/lib/pharmacist/utils/pricing";
import { LocationMap, LocationMapSkeleton } from "@/components/shared/LocationMap";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";

export function WarehouseDetailsScreen() {
  const { id } = useParams();
  const { service, refreshCart } = usePharmacist();
  const { data, loading, error, reload } = useAsyncData(() => service.getWarehouseDetails(id), `warehouse-${id}`);
  const [q, setQ] = useState("");
  const [activeTab, setActiveTab] = useState("offers"); // "offers" | "map"

  async function add(offer) {
    try {
      await service.addToCart(offer.id, Math.max(1, offer.minimumOrderQuantity));
      await refreshCart();
      toast.success(`أُضيف ${offer.medicine?.nameAr} من هذا المخزن إلى سلة التوريد.`);
    } catch (err) {
      toast.error(err?.message ?? "تعذّر إضافة الصنف.");
    }
  }

  if (loading) {
    return (
      <>
        <PhPageHead title="تفاصيل المخزن" breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "المخازن", href: "/pharmacist/warehouses" }, { label: "التفاصيل" }]} />
        <PhPanel><PhRowsSkeleton rows={5} /></PhPanel>
      </>
    );
  }
  if (error || !data) {
    return <PhEmpty title="المخزن غير موجود" body={error ?? "المعرّف غير صحيح أو المخزن خارج العينة."} action={<PhButton as="link" href="/pharmacist/warehouses">دليل المخازن</PhButton>} />;
  }

  const { warehouse, offers, medicineCount } = data;
  const filtered = offers.filter((o) => !q || `${o.medicine?.nameAr} ${o.medicine?.name} ${o.medicine?.activeIngredient}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <>
      <PhPageHead
        title={warehouse.nameAr}
        subtitle={`${warehouse.area} — ${formatCount(medicineCount)} دواءً في كتالوج المخزن (بيانات تجريبية)`}
        breadcrumbs={[
          { label: "بوابة الصيدلي", href: "/pharmacist/dashboard" },
          { label: "المخازن", href: "/pharmacist/warehouses" },
          { label: warehouse.nameAr },
        ]}
        action={<Link href="/pharmacist/warehouses" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> رجوع للدليل</Link>}
      />

      <div className="grid gap-5 [&>*]:min-w-0 lg:grid-cols-[300px_1fr]">
        <PhPanel title="معلومات المخزن">
          <dl className="divide-y px-4 py-2 text-xs">
            {[
              ["الاسم", warehouse.nameAr],
              ["الاسم اللاتيني", warehouse.name],
              ["المنطقة", warehouse.area],
              ["العنوان", warehouse.address],
              ["ساعات العمل", warehouse.workingHours],
              ["مسؤول الاتصال", warehouse.contactPerson],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 py-2.5">
                <dt className="shrink-0 text-muted-foreground">{label}</dt>
                <dd className="text-start font-semibold text-navy">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="space-y-1 border-t px-4 py-3 text-xs" dir="ltr">
            <a href={`tel:${warehouse.phone.replace(/\s/g, "")}`} className="tabular block text-start text-brand-blue hover:underline">{warehouse.phone}</a>
            <a href={`mailto:${warehouse.email}`} className="block text-start text-brand-blue hover:underline">{warehouse.email}</a>
          </div>
          <div className="p-4 pt-0">
            {warehouse.isActive ? <PhBadge tone="teal">مخزن نشط</PhBadge> : <PhNotice tone="warning">هذا المخزن غير نشط في العينة التجريبية؛ عروضه معروضة للمراجعة فقط.</PhNotice>}
          </div>
        </PhPanel>

        <div className="space-y-5">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="offers">
                <List className="size-4 me-2" />
                العروض
              </TabsTrigger>
              <TabsTrigger value="map">
                <Map className="size-4 me-2" />
                الخريطة
              </TabsTrigger>
            </TabsList>

            <TabsContent value="offers" className="mt-4 space-y-5">
              <PhPanel title="ابحث في كتالوج المخزن" subtitle="نفس بيانات العروض المستخدمة في البحث والمقارنة">
                <div className="p-4">
                  <PhInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم الدواء أو المادة الفعالة" aria-label="بحث داخل كتالوج المخزن" />
                </div>
              </PhPanel>

              <PhPanel title={`العروض (${formatCount(filtered.length)})`}>
                {filtered.length === 0 ? (
                  <PhEmpty className="border-0" title="لا توجد عروض مطابقة" body="جرّب اسمًا آخر أو امسح البحث." />
                ) : (
                  <PhTable headers={["الدواء", "السعر", "الخصم", "الكمية", "الحد الأدنى", "الحالة", "آخر تحديث", ""]}>
                    {filtered.map((o) => (
                      <tr key={o.id} className="hover:bg-muted/40">
                        <td className="px-3 py-3">
                          <Link href={`/pharmacist/medicines/${o.medicineId}`} className="block font-bold text-navy hover:underline">{o.medicine?.nameAr}</Link>
                          <span className="block text-[11px] text-muted-foreground">{o.medicine?.activeIngredient}</span>
                        </td>
                        <td className="px-3 py-3"><PhMoney value={o.effectivePrice} strong /></td>
                        <td className="px-3 py-3">{o.discountPercentage ? <PhBadge tone="teal">{o.discountPercentage}%</PhBadge> : "—"}</td>
                        <td className="tabular px-3 py-3">{formatCount(o.availableQuantity)}</td>
                        <td className="tabular px-3 py-3">{formatCount(o.minimumOrderQuantity)}</td>
                        <td className="px-3 py-3"><PhStockBadge availability={o.availability} /></td>
                        <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(o.updatedAt)}</td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => add(o)}
                            disabled={o.availability === "out_of_stock" || warehouse.isActive === false}
                            className="inline-flex items-center gap-1 rounded bg-teal px-2 py-1 text-[11px] font-semibold text-primary-foreground disabled:opacity-40"
                          >
                            <ShoppingCart className="size-3" /> إضافة
                          </button>
                        </td>
                      </tr>
                    ))}
                  </PhTable>
                )}
              </PhPanel>
            </TabsContent>

            <TabsContent value="map" className="mt-4">
              <div className="h-[500px]">
                <LocationMap
                  locations={[warehouse]}
                  selectedLocationId={warehouse.id}
                  height="100%"
                  locationType="warehouse"
                  interactive={true}
                />
              </div>
              
              <div className="mt-4 p-4 bg-card border border-border rounded-xl">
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
                    <PhButton variant="primary" asChild>
                      <a href={`https://www.google.com/maps/dir/?api=1&destination=${warehouse.latitude},${warehouse.longitude}`} target="_blank" rel="noopener noreferrer">
                        <Navigation className="size-3.5 me-1" />
                        الاتجاهات
                      </a>
                    </PhButton>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
          
          <PhNotice tone="warning">الأسعار والكميات وأرقام التواصل كلها قيم وهمية للعرض فقط.</PhNotice>
        </div>
      </div>
    </>
  );
}
