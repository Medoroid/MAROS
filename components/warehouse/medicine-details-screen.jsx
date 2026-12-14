"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Boxes, Pencil, Plus, Tag } from "lucide-react";
import { formatCount, formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useWarehouse } from "./warehouse-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashMoney,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashStatus,
  DashTable,
} from "@/components/dashboard/ui";

export function MedicineDetailsScreen() {
  const { id } = useParams();
  const { service } = useWarehouse();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getMedicine(id), `warehouse-medicine-${id}`);

  if (loading) {
    return (
      <>
        <DashPageHead title={tr("تفاصيل الدواء", "Medicine details")} />
        <DashPanel><DashRowsSkeleton rows={6} /></DashPanel>
      </>
    );
  }

  if (error || !data) {
    return (
      <DashEmpty
        title={tr("الدواء غير موجود", "Medicine not found")}
        body={error ?? tr("ربما المعرّف غير صحيح أو الدواء تابع لمخزن آخر.", "The id may be invalid or the medicine belongs to another warehouse.")}
        action={<DashButton as="link" href="/warehouse/medicines">{tr("كل الأدوية", "All medicines")}</DashButton>}
      />
    );
  }

  const { medicine, inventory, offers, movements, orders } = data;

  return (
    <>
      <DashPageHead
        title={medicine.nameAr}
        subtitle={`${medicine.name} · ${medicine.strength} · ${medicine.form}`}
        breadcrumbs={[
          { label: tr("لوحة المخزن", "Warehouse overview"), href: "/warehouse/dashboard" },
          { label: tr("الأدوية", "Medicines"), href: "/warehouse/medicines" },
          { label: medicine.nameAr },
        ]}
        action={
          <div className="flex flex-wrap gap-2">
            <DashButton as="link" href={`/warehouse/medicines/${medicine.id}/edit`} size="sm" variant="outline">
              <Pencil className="size-3.5" /> {tr("تعديل", "Edit")}
            </DashButton>
            <DashButton as="link" href={`/warehouse/offers/new?medicine=${medicine.medicineId}`} size="sm">
              <Tag className="size-3.5" /> {tr("إنشاء عرض", "Create offer")}
            </DashButton>
          </div>
        }
      />

      <div className="grid min-w-0 gap-5 [&>*]:min-w-0 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-5">
          <DashPanel title={tr("بيانات الدواء", "Medicine identity")} action={<div className="flex gap-1"><DashStatus status={medicine.availability} /><DashBadge tone={medicine.isPublished ? "blue" : "warning"}>{medicine.isPublished ? tr("منشور", "Published") : tr("غير منشور", "Unpublished")}</DashBadge></div>}>
            <dl className="grid gap-x-5 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                [tr("الاسم العربي", "Arabic name"), medicine.nameAr],
                [tr("الاسم الإنجليزي", "English name"), medicine.name],
                [tr("المادة الفعالة", "Active ingredient"), medicine.activeIngredient || "—"],
                [tr("التركيز", "Strength"), medicine.strength || "—"],
                [tr("الشكل الدوائي", "Dosage form"), medicine.form],
                [tr("حجم العبوة", "Pack size"), medicine.packSize || "—"],
                [tr("التصنيف", "Category"), medicine.category],
                [tr("الشركة المصنعة", "Manufacturer"), medicine.manufacturer || "—"],
                [tr("الباركود", "Barcode"), medicine.barcode || "—"],
                [tr("يتطلب روشتة", "Prescription"), medicine.requiresPrescription ? tr("نعم", "Yes") : tr("لا", "No")],
                [tr("تاريخ الإضافة", "Created"), formatDate(medicine.createdAt)],
                [tr("آخر تحديث", "Updated"), formatDate(medicine.updatedAt)],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-[10px] text-muted-foreground">{label}</dt>
                  <dd className="mt-1 break-words text-xs font-semibold text-navy" dir="auto">{value}</dd>
                </div>
              ))}
              {medicine.description && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <dt className="text-[10px] text-muted-foreground">{tr("الوصف", "Description")}</dt>
                  <dd className="mt-1 text-xs leading-6 text-muted-foreground">{medicine.description}</dd>
                </div>
              )}
            </dl>
          </DashPanel>

          <DashPanel title={tr("سجل حركات المخزون", "Inventory movements")} subtitle={tr("كل حركة تحفظ الكمية السابقة والجديدة والسبب والمستخدم.", "Each movement stores previous/new quantity, reason, and user.")}>
            {movements.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد حركات بعد.", "No movements yet.")}</p>
            ) : (
              <DashTable headers={[tr("النوع", "Type"), tr("السابق", "Previous"), tr("الجديد", "New"), tr("السبب", "Reason"), tr("التاريخ", "Date")]} minWidth={620}>
                {movements.map((movement) => (
                  <tr key={movement.id}>
                    <td className="px-3 py-3"><DashBadge tone={movement.type === "add" || movement.type === "initial" ? "teal" : movement.type === "sale" ? "blue" : "warning"}>{movement.type}</DashBadge></td>
                    <td className="tabular px-3 py-3">{formatCount(movement.previousQuantity)}</td>
                    <td className="tabular px-3 py-3 font-bold text-navy">{formatCount(movement.newQuantity)}</td>
                    <td className="px-3 py-3">{movement.reason}</td>
                    <td className="px-3 py-3 text-[10px] text-muted-foreground">{formatDate(movement.at)}</td>
                  </tr>
                ))}
              </DashTable>
            )}
          </DashPanel>

          <DashPanel title={tr("الطلبات التي تحتوي على الدواء", "Orders containing this medicine")} subtitle={tr("من طلبات هذا المخزن فقط.", "This warehouse's orders only.")}>
            {orders.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات تحتوي على هذا الدواء.", "No orders contain this medicine.")}</p>
            ) : (
              <DashTable headers={[tr("الطلب", "Order"), tr("التاريخ", "Date"), tr("الكمية", "Qty"), tr("الإجمالي", "Total"), tr("الحالة", "Status")]} minWidth={560}>
                {orders.map((order) => {
                  const item = order.items.find((i) => i.medicineId === medicine.medicineId);
                  return (
                    <tr key={order.id}>
                      <td className="px-3 py-3"><Link href={`/warehouse/orders/${order.id}`} className="font-bold text-brand-blue hover:underline">{order.orderNumber}</Link></td>
                      <td className="px-3 py-3 text-muted-foreground">{formatDate(order.createdAt)}</td>
                      <td className="tabular px-3 py-3">{formatCount(item?.quantity ?? 0)}</td>
                      <td className="px-3 py-3"><DashMoney value={order.total} /></td>
                      <td className="px-3 py-3"><DashStatus status={order.status} /></td>
                    </tr>
                  );
                })}
              </DashTable>
            )}
          </DashPanel>
        </div>

        <aside className="min-w-0 space-y-5">
          <DashPanel title={tr("المخزون والسعر", "Inventory & price")}>
            <div className="space-y-4 p-4">
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded border bg-muted/30 p-3"><p className="text-[10px] text-muted-foreground">{tr("المتاح", "Available")}</p><p className="tabular mt-1 text-lg font-bold text-navy">{formatCount(medicine.availableQuantity)}</p></div>
                <div className="rounded border bg-muted/30 p-3"><p className="text-[10px] text-muted-foreground">{tr("محجوز", "Reserved")}</p><p className="tabular mt-1 text-lg font-bold text-warning">{formatCount(medicine.reservedQuantity)}</p></div>
                <div className="rounded border bg-muted/30 p-3"><p className="text-[10px] text-muted-foreground">{tr("الرصيد الكلي", "Total stock")}</p><p className="tabular mt-1 text-lg font-bold text-navy">{formatCount(inventory?.quantity ?? 0)}</p></div>
                <div className="rounded border bg-muted/30 p-3"><p className="text-[10px] text-muted-foreground">{tr("حد التنبيه", "Threshold")}</p><p className="tabular mt-1 text-lg font-bold text-navy">{formatCount(medicine.minThreshold)}</p></div>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">{tr("سعر القائمة", "List price")}</p>
                <p className="mt-0.5 text-lg font-bold text-navy">{formatMoney(medicine.basePrice)}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">{tr("السعر بعد العرض الحالي", "Price after current offer")}: {formatMoney(medicine.effectivePrice)}</p>
              </div>
              <DashButton as="link" href={`/warehouse/inventory?medicine=${medicine.medicineId}`} variant="outline" className="w-full">
                <Boxes className="size-4" /> {tr("تعديل المخزون", "Update inventory")}
              </DashButton>
            </div>
          </DashPanel>

          <DashPanel title={tr("العروض المرتبطة", "Linked offers")} action={<Link href={`/warehouse/offers/new?medicine=${medicine.medicineId}`} aria-label={tr("إضافة عرض", "Add offer")} className="text-brand-blue"><Plus className="size-4" /></Link>}>
            {offers.length === 0 ? (
              <div className="p-4 text-center">
                <p className="text-xs text-muted-foreground">{tr("لا يوجد عرض لهذا الدواء.", "No offer for this medicine.")}</p>
                <DashButton as="link" href={`/warehouse/offers/new?medicine=${medicine.medicineId}`} size="sm" className="mt-3">{tr("إنشاء عرض", "Create offer")}</DashButton>
              </div>
            ) : (
              <ul className="divide-y">
                {offers.map((offer) => (
                  <li key={offer.id} className="px-4 py-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-teal">{formatMoney(offer.price)}</span>
                      <DashStatus status={offer.status} />
                    </div>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {tr("خصم", "Discount")} {offer.discountPercentage}% · {tr("أقل كمية", "Min qty")} {offer.minimumOrderQuantity}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{offer.validFrom} → {offer.validTo}</p>
                    <Link href={`/warehouse/offers/${offer.id}/edit`} className="mt-1 inline-block text-[11px] font-bold text-brand-blue">{tr("تعديل العرض", "Edit offer")}</Link>
                  </li>
                ))}
              </ul>
            )}
          </DashPanel>

          <DashNotice tone="warning">
            {tr(
              "الأسعار هنا السعر الحالي للكتالوج. الطلبات السابقة تحتفظ بسعر الوحدة والخصم وقت الإنشاء.",
              "Prices here are current catalogue prices. Earlier orders keep their creation-time unit price and discount.",
            )}
          </DashNotice>
        </aside>
      </div>
    </>
  );
}
