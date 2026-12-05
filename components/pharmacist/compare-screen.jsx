"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Award, Boxes, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { PhBadge, PhButton, PhEmpty, PhField, PhInput, PhMoney, PhNotice, PhPageHead, PhPanel, PhRowsSkeleton, PhSelect, PhStockBadge, PhTable } from "./ui";
import { formatCount } from "@/lib/pharmacist/utils/pricing";
import { validateCartItem } from "@/lib/pharmacist/utils/validation";

export function CompareScreen() {
  const { service, refreshCart } = usePharmacist();
  const list = useAsyncData(() => service.searchMedicines({ sort: "name" }), "compare-list");
  const [medicineId, setMedicineId] = useState("");
  const [quantities, setQuantities] = useState({});
  const [saving, setSaving] = useState(null);

  const selected = list.data?.find((m) => m.id === medicineId) ?? null;
  const offers = selected?.offers ?? [];
  const available = offers.filter((o) => o.availability !== "out_of_stock" && o.warehouse?.isActive !== false);
  const bestPrice = available.length ? Math.min(...available.map((o) => o.effectivePrice)) : null;
  const maxQty = offers.length ? Math.max(...offers.map((o) => o.availableQuantity)) : 0;

  async function add(offer) {
    const quantity = Number(quantities[offer.id] ?? offer.minimumOrderQuantity);
    const check = validateCartItem(offer, quantity);
    if (!check.ok) return toast.error(check.error);
    setSaving(offer.id);
    try {
      await service.addToCart(offer.id, quantity);
      await refreshCart();
      toast.success(`أُضيف العرض إلى سلة التوريد من ${offer.warehouse?.nameAr}.`);
    } catch (err) {
      toast.error(err?.message ?? "تعذّر إضافة العرض.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <>
      <PhPageHead
        title="مقارنة عروض المخازن"
        subtitle="قارن السعر والخصم والكمية والحد الأدنى للطلب لدواء واحد عبر عدة مخازن."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "مقارنة الأسعار" }]}
        action={<Link href="/pharmacist/medicines" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> البحث عن دواء</Link>}
      />

      <PhPanel title="اختر الدواء" subtitle="المقارنة تستخدم نفس بيانات عروض المخازن المستخدمة في البحث">
        <div className="grid gap-3 p-4 md:grid-cols-[1fr_auto] md:items-end">
          <PhField label="الدواء">
            <PhSelect value={medicineId} onChange={(e) => { setMedicineId(e.target.value); setQuantities({}); }}>
              <option value="">— اختر دواءً —</option>
              {list.data?.map((m) => <option key={m.id} value={m.id}>{m.nameAr} — {m.activeIngredient}</option>)}
            </PhSelect>
          </PhField>
          <PhButton as="link" href={selected ? `/pharmacist/medicines/${selected.id}` : "/pharmacist/medicines"} variant="outline" size="md">
            تفاصيل الدواء
          </PhButton>
        </div>
      </PhPanel>

      <div className="mt-5">
        {list.loading ? (
          <PhPanel><PhRowsSkeleton rows={5} /></PhPanel>
        ) : list.error ? (
          <PhEmpty title="تعذّر تحميل الكتالوج" body={list.error} action={<PhButton onClick={list.reload}>إعادة المحاولة</PhButton>} />
        ) : !selected ? (
          <PhEmpty title="ابدأ باختيار دواء" body="ستظهر عروض المخازن المقارنة فور اختيارك لدواء من القائمة." />
        ) : offers.length === 0 ? (
          <PhEmpty title="لا توجد عروض لهذا الدواء" body="جرّب دواءً آخر — بعض الأدوية في العينة لا عروض لها." />
        ) : (
          <PhPanel title={`عروض ${selected.nameAr}`} subtitle={`${formatCount(offers.length)} عروضًا — الأقل سعرًا والأعلى كمية معلَّمان أدناه`}>
            <div className="grid gap-2 border-b p-4 sm:grid-cols-2">
              <PhNotice tone="teal" className="items-center">
                <Award className="size-4 shrink-0" /> أقل سعر متاح: <PhMoney value={bestPrice} strong />
              </PhNotice>
              <PhNotice tone="blue" className="items-center">
                <Boxes className="size-4 shrink-0" /> أعلى كمية معروضة: {formatCount(maxQty)} وحدة
              </PhNotice>
            </div>
            <PhTable headers={["المخزن", "السعر الأصلي", "الخصم", "السعر بعد الخصم", "الكمية", "الحد الأدنى", "الحالة", "الكمية المطلوبة", ""]}>
              {offers.map((o) => {
                const qty = Number(quantities[o.id] ?? o.minimumOrderQuantity);
                const invalid = !validateCartItem(o, qty).ok;
                return (
                  <tr key={o.id} className="hover:bg-muted/40">
                    <td className="px-3 py-3">
                      <span className="block font-bold text-navy">{o.warehouse?.nameAr}</span>
                      <span className="block text-[11px] text-muted-foreground">{o.warehouse?.area}</span>
                      <span className="mt-1 flex flex-wrap gap-1">
                        {bestPrice !== null && o.effectivePrice === bestPrice && o.warehouse?.isActive !== false && o.availability !== "out_of_stock" && (
                          <PhBadge tone="teal">أقل سعر</PhBadge>
                        )}
                        {o.availableQuantity === maxQty && maxQty > 0 && <PhBadge tone="blue">أعلى كمية</PhBadge>}
                      </span>
                    </td>
                    <td className="tabular px-3 py-3 text-muted-foreground line-through">{o.originalPrice ? <PhMoney value={o.originalPrice} /> : "—"}</td>
                    <td className="px-3 py-3">{o.discountPercentage ? <PhBadge tone="teal">{o.discountPercentage}%</PhBadge> : "—"}</td>
                    <td className="px-3 py-3"><PhMoney value={o.effectivePrice} strong /></td>
                    <td className="tabular px-3 py-3">{formatCount(o.availableQuantity)}</td>
                    <td className="tabular px-3 py-3">{formatCount(o.minimumOrderQuantity)}</td>
                    <td className="px-3 py-3"><PhStockBadge availability={o.availability} /></td>
                    <td className="px-3 py-3">
                      <PhInput type="number" min={o.minimumOrderQuantity} max={o.availableQuantity} value={qty} onChange={(e) => setQuantities((q) => ({ ...q, [o.id]: Number(e.target.value) }))} className="h-8 w-20" aria-label={`كمية ${o.warehouse?.nameAr}`} />
                    </td>
                    <td className="px-3 py-3">
                      <PhButton size="sm" variant="teal" disabled={invalid || saving === o.id || o.warehouse?.isActive === false} onClick={() => add(o)}>
                        <ShoppingCart className="size-3" /> إضافة
                      </PhButton>
                    </td>
                  </tr>
                );
              })}
            </PhTable>
          </PhPanel>
        )}
      </div>

      <PhNotice tone="warning" className="mt-4">
        لا يُعتبر العرض الأرخص «الأفضل» تلقائيًا؛ راجع الكمية المتاحة والحد الأدنى وحالة المخزن قبل الإضافة.
      </PhNotice>
    </>
  );
}
