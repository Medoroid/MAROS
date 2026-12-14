"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Pencil, Plus, Power, RefreshCw, Tag } from "lucide-react";
import { toast } from "sonner";
import { formatCount, formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useWarehouse } from "./warehouse-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashButton,
  DashEmpty,
  DashField,
  DashMoney,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
  DashStatus,
  DashTable,
  DashBadge,
  SearchInput,
} from "@/components/dashboard/ui";

const STATUS_FILTERS = [
  ["", "كل العروض", "All offers"],
  ["active", "نشط", "Active"],
  ["scheduled", "مجدول", "Scheduled"],
  ["expired", "منتهي", "Expired"],
  ["inactive", "معطّل", "Inactive"],
];

export function WarehouseOffersScreen() {
  const { service } = useWarehouse();
  const { tr } = useDashboardLocale();
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("ending");
  const [busyId, setBusyId] = useState(null);
  const { data, loading, error, reload } = useAsyncData(
    () => service.getOffers({ status, q, sort }),
    `warehouse-offers-${status}-${q}-${sort}`,
  );

  const counts = data?.counts;

  async function toggle(offer) {
    setBusyId(offer.id);
    try {
      await service.toggleOffer(offer.id);
      toast.success(offer.isActive ? "تم تعطيل العرض." : "تم تفعيل العرض.");
      reload();
    } catch (err) {
      toast.error(err?.message ?? "تعذّر تغيير حالة العرض.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <DashPageHead
        title={tr("عروض المخزن", "Warehouse offers")}
        subtitle={tr(
          "خصومات مؤقتة فوق سعر القائمة في المخزون. السعر النهائي يُحسب تلقائيًا ولا يمكن أن يتجاوز سعر القائمة.",
          "Time-limited discounts on top of the inventory list price. The final price is computed automatically and can never exceed list price.",
        )}
        breadcrumbs={[{ label: tr("لوحة المخزن", "Warehouse overview"), href: "/warehouse/dashboard" }, { label: tr("العروض", "Offers") }]}
        action={
          <div className="flex flex-wrap gap-2">
            <DashButton type="button" variant="outline" size="sm" onClick={reload}><RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>
            <DashButton as="link" href="/warehouse/offers/new" size="sm"><Plus className="size-3.5" /> {tr("عرض جديد", "New offer")}</DashButton>
          </div>
        }
      />

      {counts && (
        <div className="mb-4 flex flex-wrap gap-2">
          {STATUS_FILTERS.map(([key, ar, en]) => {
            const value = key ? counts[key] : data.total;
            return (
              <button
                key={key || "all"}
                type="button"
                onClick={() => setStatus(key)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${status === key ? "border-navy bg-navy text-white" : "bg-card text-muted-foreground hover:bg-muted"}`}
              >
                {tr(ar, en)} <span className="tabular rounded-full bg-white/20 px-1.5">{formatCount(value ?? 0)}</span>
              </button>
            );
          })}
        </div>
      )}

      <DashPanel className="mb-4" title={tr("بحث وفلترة", "Search & filters")}>
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashField label={tr("بحث عن دواء", "Search medicine")} className="sm:col-span-2">
            <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("الاسم العربي أو الإنجليزي", "Arabic or English name")} />
          </DashField>
          <DashField label={tr("الحالة", "Status")}>
            <DashSelect value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUS_FILTERS.map(([key, ar, en]) => <option key={key || "all"} value={key}>{tr(ar, en)}</option>)}
            </DashSelect>
          </DashField>
          <DashField label={tr("الترتيب", "Sort")}>
            <DashSelect value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="ending">{tr("الأقرب انتهاءً", "Ending soon")}</option>
              <option value="discount">{tr("أعلى خصم", "Highest discount")}</option>
            </DashSelect>
          </DashField>
        </div>
      </DashPanel>

      {error && <DashEmpty title={tr("تعذّر تحميل العروض", "Offers could not be loaded")} body={error} action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>} />}

      {!error && (
        <DashPanel title={tr("قائمة العروض", "Offer list")} subtitle={tr("العرض يربط دواءً واحدًا بفترة صلاحية وخصم وحد أدنى للطلب.", "Each offer links one medicine to a validity window, a discount, and a minimum order quantity.")}>
          {loading ? (
            <DashRowsSkeleton rows={7} />
          ) : !data?.items?.length ? (
            <DashEmpty
              className="border-0"
              title={q || status ? tr("لا توجد عروض مطابقة", "No matching offers") : tr("لا توجد عروض بعد", "No offers yet")}
              body={q || status ? tr("غيّر الفلتر لعرض كل العروض.", "Change the filter to see all offers.") : tr("أنشئ أول عرض على دواء متوفر في مخزون المخزن.", "Create the first offer for a medicine available in inventory.")}
              action={<DashButton as="link" href="/warehouse/offers/new">{tr("عرض جديد", "New offer")}</DashButton>}
            />
          ) : (
            <DashTable
              headers={[
                tr("الدواء", "Medicine"),
                tr("سعر القائمة", "List price"),
                tr("الخصم", "Discount"),
                tr("السعر النهائي", "Final price"),
                tr("أقل كمية", "Min qty"),
                tr("المتاح", "Available"),
                tr("الصلاحية", "Validity"),
                tr("الحالة", "Status"),
                "",
              ]}
              minWidth={1000}
            >
              {data.items.map((offer) => (
                <tr key={offer.id} className="hover:bg-muted/30">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      {offer.medicine?.id ? (
                        <Link href={`/warehouse/medicines/${offer.medicine.id}`} className="font-bold text-brand-blue hover:underline">
                          {offer.medicine.nameAr}
                        </Link>
                      ) : (
                        <span className="font-bold text-navy">{offer.medicineId}</span>
                      )}
                    </div>
                    <span className="block text-[10px] text-muted-foreground" dir="ltr">{offer.medicine?.name} · {offer.medicine?.strength}</span>
                  </td>
                  <td className="px-3 py-3"><DashMoney value={offer.originalPrice} /></td>
                  <td className="px-3 py-3">{offer.discountPercentage ? <DashBadge tone="teal">{offer.discountPercentage}%</DashBadge> : "—"}</td>
                  <td className="px-3 py-3"><DashMoney value={offer.price} strong /></td>
                  <td className="tabular px-3 py-3">{formatCount(offer.minimumOrderQuantity)}</td>
                  <td className="tabular px-3 py-3">
                    <span className={offer.availableQuantity > 0 ? "font-bold text-navy" : "font-bold text-destructive"}>{formatCount(offer.availableQuantity)}</span>
                    <span className="block text-[9px] text-muted-foreground">{tr("محجوز", "Reserved")} {formatCount(offer.inventory?.reservedQuantity ?? 0)}</span>
                  </td>
                  <td className="px-3 py-3 text-[10px] text-muted-foreground">
                    {offer.validFrom} → {offer.validTo}
                    <span className="mt-1 block flex items-center gap-1"><Tag className="size-3" /> {formatDate(offer.updatedAt)}</span>
                  </td>
                  <td className="px-3 py-3"><DashStatus status={offer.status} /></td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/warehouse/offers/${offer.id}/edit`} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue">
                        <Pencil className="size-3" /> {tr("تعديل", "Edit")}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggle(offer)}
                        disabled={busyId === offer.id}
                        className={`inline-flex items-center gap-1 text-[11px] font-bold ${offer.isActive ? "text-destructive" : "text-teal"} disabled:opacity-50`}
                      >
                        <Power className="size-3" /> {offer.isActive ? tr("تعطيل", "Disable") : tr("تفعيل", "Enable")}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </DashTable>
          )}
        </DashPanel>
      )}

      <p className="mt-4 flex items-start gap-2 text-[10px] text-muted-foreground">
        <ArrowLeft className="mt-0.5 size-3.5 shrink-0" />
        {tr(
          "الحذف غير متاح في هذا العرض حفاظًا على السجل. تعطيل العرض يمنع استخدامه في العروض الحالية، وتعديله لا يغيّر أسعار الطلبات المحفوظة مسبقًا.",
          "Deletion is unavailable in this demo to preserve history. Disabling prevents current use, and edits never change prices already snapshotted in orders.",
        )}
      </p>
    </>
  );
}
