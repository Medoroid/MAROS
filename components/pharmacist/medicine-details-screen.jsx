"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { PhBadge, PhButton, PhEmpty, PhField, PhInput, PhMoney, PhNotice, PhPageHead, PhPanel, PhRowsSkeleton, PhStockBadge, PhTable } from "./ui";
import { formatCount, formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { validateCartItem } from "@/lib/pharmacist/utils/validation";

export function MedicineDetailsScreen() {
  const { id } = useParams();
  const { service, refreshCart } = usePharmacist();
  const { data, loading, error, reload } = useAsyncData(() => service.getMedicineDetails(id), `medicine-${id}`);
  const [quantities, setQuantities] = useState({});
  const [saving, setSaving] = useState(null);

  async function add(offer) {
    const quantity = Number(quantities[offer.id] ?? offer.minimumOrderQuantity);
    const check = validateCartItem(offer, quantity);
    if (!check.ok) return toast.error(check.error);
    setSaving(offer.id);
    try {
      await service.addToCart(offer.id, quantity);
      await refreshCart();
      toast.success(`أُضيف ${formatCount(quantity)} من ${offer.warehouse?.nameAr} إلى سلة التوريد.`);
    } catch (err) {
      toast.error(err?.message ?? "تعذّر إضافة الصنف.");
    } finally {
      setSaving(null);
    }
  }

  if (loading) {
    return (
      <>
        <PhPageHead title="تفاصيل الدواء" breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "بحث الأدوية", href: "/pharmacist/medicines" }, { label: "التفاصيل" }]} />
        <PhPanel><PhRowsSkeleton rows={4} /></PhPanel>
      </>
    );
  }

  if (error) {
    return <PhEmpty title="تعذّر تحميل التفاصيل" body={error} action={<PhButton onClick={reload}>إعادة المحاولة</PhButton>} />;
  }

  if (!data) {
    return <PhEmpty title="الدواء غير موجود" body="قد يكون المعرّف غير صحيح أو الدواء خارج الكتالوج التجريبي." action={<PhButton as="link" href="/pharmacist/medicines">العودة للبحث</PhButton>} />;
  }

  const { medicine, offers } = data;

  return (
    <>
      <PhPageHead
        title={medicine.nameAr}
        subtitle={`${medicine.name} — ${medicine.activeIngredient}`}
        breadcrumbs={[
          { label: "بوابة الصيدلي", href: "/pharmacist/dashboard" },
          { label: "بحث الأدوية", href: "/pharmacist/medicines" },
          { label: medicine.nameAr },
        ]}
        action={<Link href="/pharmacist/medicines" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> رجوع للبحث</Link>}
      />

      <div className="grid gap-5 [&>*]:min-w-0 lg:grid-cols-[300px_1fr]">
        <PhPanel title="بيانات الدواء" subtitle="هوية المنتج كما في الكتالوج التجريبي">
          <dl className="divide-y px-4 py-2 text-xs">
            {[
              ["الاسم التجاري", medicine.name],
              ["المادة الفعالة", medicine.activeIngredient],
              ["التركيز", medicine.strength],
              ["الشكل الدوائي", medicine.form],
              ["العبوة", medicine.packSize],
              ["الفئة", medicine.categoryLabel],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 py-2.5">
                <dt className="shrink-0 text-muted-foreground">{label}</dt>
                <dd dir="auto" className="text-start font-semibold text-navy">{value}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-muted-foreground">الروشتة</dt>
              <dd>{medicine.requiresPrescription ? <PhBadge tone="blue">يحتاج روشتة</PhBadge> : <PhBadge tone="muted">لا يحتاج</PhBadge>}</dd>
            </div>
          </dl>
          <div className="p-4 pt-0">
            <PhNotice tone="warning">لا تتضمن البيانات أي استعمالات أو جرعات علاجية — هوية المنتج فقط.</PhNotice>
          </div>
        </PhPanel>

        <div className="space-y-5">
          <PhPanel title="عروض المخازن" subtitle={`${formatCount(offers.length)} عرضًا تجريبيًا — مرتّبة من الأقل سعرًا`}>
            {offers.length === 0 ? (
              <PhEmpty className="border-0" title="لا توجد عروض متاحة" body="هذا الدواء غير معروض لدى أي مخزن في العينة التجريبية." />
            ) : (
              <PhTable headers={["المخزن", "السعر", "الخصم", "الكمية", "الحد الأدنى", "الحالة", "آخر تحديث", "الكمية المطلوبة", ""]} >
                {offers.map((o) => {
                  const qty = Number(quantities[o.id] ?? o.minimumOrderQuantity);
                  const invalid = !validateCartItem(o, qty).ok;
                  return (
                    <tr key={o.id} className={o.availability === "out_of_stock" || o.warehouse?.isActive === false ? "opacity-60" : "hover:bg-muted/40"}>
                      <td className="px-3 py-3">
                        <span className="block font-bold text-navy">{o.warehouse?.nameAr ?? "مخزن غير معروف"}</span>
                        <span className="block text-[11px] text-muted-foreground">{o.warehouse?.area}</span>
                      </td>
                      <td className="px-3 py-3">
                        <PhMoney value={o.effectivePrice} strong />
                        {o.originalPrice && <span className="tabular block text-[11px] text-muted-foreground line-through">{formatMoney(o.originalPrice)}</span>}
                      </td>
                      <td className="px-3 py-3">{o.discountPercentage ? <PhBadge tone="teal">{o.discountPercentage}%</PhBadge> : "—"}</td>
                      <td className="tabular px-3 py-3">{formatCount(o.availableQuantity)}</td>
                      <td className="tabular px-3 py-3">{formatCount(o.minimumOrderQuantity)}</td>
                      <td className="px-3 py-3">
                        <PhStockBadge availability={o.availability} />
                        {o.warehouse?.isActive === false && <span className="mt-1 block text-[10px] text-muted-foreground">المخزن غير نشط</span>}
                      </td>
                      <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(o.updatedAt)}</td>
                      <td className="px-3 py-3">
                        <PhField>
                          <PhInput
                            type="number"
                            min={o.minimumOrderQuantity}
                            max={o.availableQuantity}
                            value={qty}
                            onChange={(e) => setQuantities((q) => ({ ...q, [o.id]: Number(e.target.value) }))}
                            aria-label={`الكمية المطلوبة من ${o.warehouse?.nameAr}`}
                            className="h-8 w-20"
                          />
                        </PhField>
                      </td>
                      <td className="px-3 py-3">
                        <PhButton
                          size="sm"
                          variant="teal"
                          disabled={invalid || saving === o.id || o.warehouse?.isActive === false}
                          onClick={() => add(o)}
                          title={invalid ? validateCartItem(o, qty).error : "إضافة لسلة التوريد"}
                        >
                          <ShoppingCart className="size-3" /> إضافة
                        </PhButton>
                      </td>
                    </tr>
                  );
                })}
              </PhTable>
            )}
          </PhPanel>

          <PhNotice tone="blue">
            الأسعار والتوفر ومدد التحديث كلها بيانات وهمية للعرض. لا يُرسل أي طلب إلى المخزن عند الإضافة.
          </PhNotice>
        </div>
      </div>
    </>
  );
}
