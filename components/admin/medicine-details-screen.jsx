"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, ClipboardList, Pill, ShieldCheck, Store } from "lucide-react";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount, formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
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

export function AdminMedicineDetailsScreen() {
  const { id } = useParams();
  const { service } = useAdmin();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getMedicine(id), `admin-medicine-${id}`);

  if (loading) {
    return (
      <>
        <DashPageHead title={tr("تفاصيل الدواء", "Medicine details")} />
        <DashPanel><DashRowsSkeleton rows={7} /></DashPanel>
      </>
    );
  }

  if (error || !data) {
    return (
      <DashEmpty
        title={tr("الدواء غير موجود", "Medicine not found")}
        body={error ?? tr("ربما المعرّف غير صحيح.", "The id may be invalid.")}
        action={<DashButton as="link" href="/admin/medicines">{tr("كل الأدوية", "All medicines")}</DashButton>}
      />
    );
  }

  const { medicine, stats } = data;
  const duplicate = medicine.duplicateName || medicine.sharedIngredient;

  return (
    <>
      <DashPageHead
        title={medicine.nameAr}
        subtitle={`${medicine.name} · ${medicine.strength} · ${medicine.form}`}
        breadcrumbs={[
          { label: tr("الإدارة", "Admin") },
          { label: tr("كتالوج الأدوية", "Catalogue"), href: "/admin/medicines" },
          { label: tr("التفاصيل", "Details") },
        ]}
        action={<Link href="/admin/medicines" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> {tr("رجوع", "Back")}</Link>}
      />

      <div className="grid min-w-0 gap-5 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="border bg-card p-4"><p className="text-[10px] text-muted-foreground">{tr("العروض", "Offers")}</p><p className="tabular mt-1 text-xl font-bold text-navy">{stats.offers}</p></div>
            <div className="border bg-card p-4"><p className="text-[10px] text-muted-foreground">{tr("المخازن", "Warehouses")}</p><p className="tabular mt-1 text-xl font-bold text-navy">{stats.warehouses}</p></div>
            <div className="border bg-card p-4"><p className="text-[10px] text-muted-foreground">{tr("الكمية المطلوبة", "Requested qty")}</p><p className="tabular mt-1 text-xl font-bold text-navy">{formatCount(stats.requestedQuantity)}</p><p className="text-[10px] text-muted-foreground">{tr(`${stats.orders} طلب توريد`, `${stats.orders} supply orders`)}</p></div>
            <div className="border bg-card p-4"><p className="text-[10px] text-muted-foreground">{tr("نطاق السعر", "Price range")}</p><p className="mt-1 text-[11px] font-bold text-navy">{stats.minPrice == null ? "—" : stats.minPrice === stats.maxPrice ? formatMoney(stats.minPrice) : `${formatMoney(stats.minPrice)} – ${formatMoney(stats.maxPrice)}`}</p></div>
          </div>

          {duplicate && (
            <DashNotice tone="warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong>{tr("مراجعة تكرار مطلوبة: ", "Duplicate review needed: ")}</strong>
                {medicine.duplicateName && <>{tr("يوجد دواء بالاسم نفسه. ", "Another medicine has the same name. ")}{medicine.duplicateNameOf.join("، ")}{" "}</>}
                {medicine.sharedIngredient && <>{tr("يشترك في المادة الفعالة مع: ", "Shares an active ingredient with: ")}{medicine.sharedIngredientOf.join("، ")}</>}
                <span className="mt-1 block text-[10px]">{tr("هذه إشارة بيانات فقط، وليست حكمًا طبيًا أو قرارًا آليًا.", "This is a data signal only, not a medical judgement or automated decision.")}</span>
              </span>
            </DashNotice>
          )}

          <DashPanel title={tr("هوية الدواء", "Medicine identity")}>
            <dl className="grid text-xs sm:grid-cols-2">
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("المعرّف", "ID")}</dt><dd className="mt-0.5 font-brand text-[11px] text-navy">{medicine.id}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("الاسم الإنجليزي", "English name")}</dt><dd className="mt-0.5 text-navy" dir="ltr">{medicine.name}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("المادة الفعالة", "Active ingredient")}</dt><dd className="mt-0.5 text-navy">{medicine.activeIngredient}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("التركيز / الشكل", "Strength / form")}</dt><dd className="mt-0.5 text-navy">{medicine.strength} · {medicine.form}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("التصنيف", "Category")}</dt><dd className="mt-0.5 text-navy">{medicine.categoryLabel}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("العبوة", "Pack")}</dt><dd className="mt-0.5 text-navy">{medicine.packSize}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("روشتة", "Prescription")}</dt><dd className="mt-0.5">{medicine.requiresPrescription ? <DashBadge tone="warning">{tr("تحتاج روشتة", "Prescription required")}</DashBadge> : <DashBadge tone="teal">{tr("لا تحتاج", "Not required")}</DashBadge>}</dd></div>
              <div className="border-b px-4 py-3"><dt className="text-[10px] text-muted-foreground">{tr("مراجعة التكرار", "Duplicate review")}</dt><dd className="mt-0.5">{duplicate ? <DashBadge tone="warning">{tr("تحتاج مراجعة", "Needs review")}</DashBadge> : <DashBadge tone="teal">{tr("سليم", "Clear")}</DashBadge>}</dd></div>
            </dl>
          </DashPanel>

          <DashPanel title={tr("عروض المخازن", "Warehouse offers")} subtitle={tr("الأسعار والكميات من بيانات عروض التوريد التجريبية.", "Prices and quantities from demo supply-offer data.")}>
            {data.offers.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد عروض لهذا الدواء.", "No offers for this medicine.")}</p>
            ) : (
              <DashTable headers={[tr("المخزن", "Warehouse"), tr("السعر", "Price"), tr("الخصم", "Discount"), tr("الحد الأدنى", "Min qty"), tr("المتاح", "Available"), tr("التوفر", "Availability"), tr("آخر تحديث", "Updated")]} minWidth={820}>
                {data.offers.map((offer) => (
                  <tr key={offer.id}>
                    <td className="px-3 py-2.5">
                      <span className="flex items-center gap-1.5 font-semibold text-navy"><Store className="size-3.5" /> {offer.warehouse?.nameAr}</span>
                      <span className="block font-brand text-[9px] text-muted-foreground">{offer.warehouseId}</span>
                    </td>
                    <td className="px-3 py-2.5 font-bold text-navy">{formatMoney(offer.price)}</td>
                    <td className="px-3 py-2.5">{offer.discountPercentage ? `${offer.discountPercentage}%` : "—"}</td>
                    <td className="tabular px-3 py-2.5">{offer.minimumOrderQuantity}</td>
                    <td className="tabular px-3 py-2.5">{formatCount(offer.availableQuantity)}</td>
                    <td className="px-3 py-2.5"><DashStatus status={offer.availability} /></td>
                    <td className="px-3 py-2.5 text-[10px] text-muted-foreground">{formatDate(offer.updatedAt)}</td>
                  </tr>
                ))}
              </DashTable>
            )}
          </DashPanel>

          <DashPanel title={tr("الطلبات المرتبطة", "Related orders")} subtitle={tr("طلبات التوريد التي تتضمن هذا الدواء — قراءة فقط.", "Supply orders containing this medicine — read-only.")}>
            {data.relatedSupplyOrders.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات توريد مرتبطة.", "No related supply orders.")}</p>
            ) : (
              <DashTable headers={[tr("الطلب", "Order"), tr("المخزن", "Warehouse"), tr("الحالة", "Status"), tr("القيمة", "Value"), tr("التاريخ", "Date")]} minWidth={620}>
                {data.relatedSupplyOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-3 py-2.5 font-bold text-navy">{order.orderNumber}</td>
                    <td className="px-3 py-2.5 text-[11px]">{order.warehouse}</td>
                    <td className="px-3 py-2.5"><DashStatus status={order.status} label={order.statusLabel} /></td>
                    <td className="px-3 py-2.5">{formatMoney(order.total)}</td>
                    <td className="px-3 py-2.5 text-[10px] text-muted-foreground">{formatDate(order.createdAt)}</td>
                  </tr>
                ))}
              </DashTable>
            )}
          </DashPanel>
        </div>

        <aside className="min-w-0 space-y-5">
          <DashPanel title={tr("ملخص المراجعة", "Review summary")}>
            <div className="space-y-3 p-4 text-[11px] leading-5 text-muted-foreground">
              <p className="flex items-start gap-2"><Pill className="mt-0.5 size-4 shrink-0" />{tr("الكتالوج الرئيسي للقراءة فقط في بوابة الإدارة.", "The master catalogue is read-only in the admin portal.")}</p>
              <p className="flex items-start gap-2"><Store className="mt-0.5 size-4 shrink-0" />{tr("العروض والأسعار والمخزون تُدار من بوابة المخزن.", "Offers, prices, and stock are managed by the warehouse portal.")}</p>
              <p className="flex items-start gap-2"><ClipboardList className="mt-0.5 size-4 shrink-0" />{tr("طلبات التوريد تُقرأ من مستودع الصيدلي ولا تُعدّل هنا.", "Supply orders are read from the pharmacist repository and never edited here.")}</p>
            </div>
          </DashPanel>
          <DashNotice tone="warning">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            {tr("بيانات الدواء والعروض وهمية لأغراض العرض، وليست نصيحة طبية.", "Medicine and offer data are fictional demo data, not medical advice.")}
          </DashNotice>
          <DashButton as="link" href="/admin/categories" variant="outline" className="w-full">{tr("إدارة التصنيفات", "Manage categories")}</DashButton>
        </aside>
      </div>
    </>
  );
}
