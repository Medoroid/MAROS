"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { PhBadge, PhButton, PhEmpty, PhInput, PhMoney, PhNotice, PhPageHead, PhPanel, PhTable } from "./ui";
import { formatCount, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { validateCartItem } from "@/lib/pharmacist/utils/validation";

export function PurchaseCartScreen() {
  const { service, cart, refreshCart } = usePharmacist();
  const [busy, setBusy] = useState(null);

  const rows = cart.rows ?? [];
  const warehouse = rows[0]?.offer?.warehouse ?? null;
  const invalidRows = rows.filter((r) => !validateCartItem(r.offer, r.quantity).ok || r.offer?.warehouse?.isActive === false);

  async function changeQuantity(row, value) {
    setBusy(row.offer.id);
    try {
      await service.updateCartItem(row.offer.id, Number(value));
      await refreshCart();
    } catch (err) {
      toast.error(err?.message ?? "تعذّر تحديث الكمية.");
    } finally {
      setBusy(null);
    }
  }

  async function remove(row) {
    await service.removeCartItem(row.offer.id);
    await refreshCart();
    toast.success("أُزيل الصنف من سلة التوريد.");
  }

  async function clear() {
    await service.clearCart();
    await refreshCart();
    toast.success("أُفرغت سلة التوريد.");
  }

  return (
    <>
      <PhPageHead
        title="سلة التوريد"
        subtitle="مسار الصيدلية إلى المخزن — منفصل تمامًا عن سلة طلبات المرضى."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "سلة التوريد" }]}
        action={
          rows.length > 0 ? (
            <PhButton variant="outline" size="sm" onClick={clear}><Trash2 className="size-3.5" /> إفراغ السلة</PhButton>
          ) : null
        }
      />

      <PhNotice tone="warning" className="mb-5">
        قاعدة السلة: كل أصناف الطلب يجب أن تكون من مخزن واحد. لا يمكن مزج عروض مخازن مختلفة في طلب توريد واحد.
      </PhNotice>

      {rows.length === 0 ? (
        <PhEmpty
          title="سلة التوريد فارغة"
          body="ابحث عن دواء أو قارن العروض ثم أضف الصنف المناسب إلى السلة لبدء طلب توريد."
          action={
            <>
              <PhButton as="link" href="/pharmacist/medicines"><ArrowLeft className="size-3.5" /> بحث الأدوية</PhButton>
              <PhButton as="link" href="/pharmacist/compare" variant="outline">مقارنة الأسعار</PhButton>
            </>
          }
        />
      ) : (
        <div className="grid gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_320px]">
          <PhPanel
            title={`أصناف الطلب (${formatCount(rows.length)})`}
            subtitle={warehouse ? `المخزن المختار: ${warehouse.nameAr}` : "لم يُحدد مخزن بعد"}
          >
            <PhTable headers={["الدواء", "المخزن", "سعر الوحدة", "الكمية", "الخصم", "المجموع", ""]}>
              {rows.map((row) => {
                const check = validateCartItem(row.offer, row.quantity);
                const inactive = row.offer?.warehouse?.isActive === false;
                return (
                  <tr key={row.offer.id} className={check.ok && !inactive ? "" : "bg-soft-error/30"}>
                    <td className="px-3 py-3">
                      <Link href={`/pharmacist/medicines/${row.offer.medicineId}`} className="font-bold text-navy hover:underline">
                        {row.offer.medicine?.nameAr}
                      </Link>
                      <span className="block text-[11px] text-muted-foreground">{row.offer.medicine?.packSize}</span>
                    </td>
                    <td className="px-3 py-3 text-xs">{row.offer.warehouse?.nameAr}</td>
                    <td className="px-3 py-3"><PhMoney value={row.offer.price} /></td>
                    <td className="px-3 py-3">
                      <PhInput
                        type="number"
                        min={row.offer.minimumOrderQuantity}
                        max={row.offer.availableQuantity}
                        value={row.quantity}
                        disabled={busy === row.offer.id}
                        onChange={(e) => changeQuantity(row, e.target.value)}
                        className="h-8 w-20"
                        aria-label={`كمية ${row.offer.medicine?.nameAr}`}
                      />
                      <span className="mt-1 block text-[10px] text-muted-foreground">
                        متاح {formatCount(row.offer.availableQuantity)} · حد أدنى {formatCount(row.offer.minimumOrderQuantity)}
                      </span>
                    </td>
                    <td className="px-3 py-3">{row.offer.discountPercentage ? <PhBadge tone="teal">{row.offer.discountPercentage}%</PhBadge> : "—"}</td>
                    <td className="px-3 py-3"><PhMoney value={row.line?.lineTotal ?? 0} strong /></td>
                    <td className="px-3 py-3">
                      <button type="button" onClick={() => remove(row)} aria-label={`حذف ${row.offer.medicine?.nameAr}`} className="rounded p-1.5 text-muted-foreground hover:bg-soft-error hover:text-destructive">
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </PhTable>
            {invalidRows.length > 0 && (
              <div className="p-4">
                <PhNotice tone="error">
                  هناك {formatCount(invalidRows.length)} أصناف غير صالحة (كمية أكبر من المتاح، أقل من الحد الأدنى، أو مخزن غير نشط). صحّحها قبل المراجعة.
                </PhNotice>
              </div>
            )}
          </PhPanel>

          <div className="space-y-4">
            <PhPanel title="ملخص السلة">
              <dl className="divide-y px-4 py-2 text-xs">
                <div className="flex justify-between py-2.5"><dt className="text-muted-foreground">المجموع قبل الخصم</dt><dd className="tabular"><PhMoney value={cart.subtotal ?? 0} /></dd></div>
                <div className="flex justify-between py-2.5"><dt className="text-muted-foreground">إجمالي الخصم</dt><dd className="tabular text-success">− {formatMoney(cart.discountTotal ?? 0)}</dd></div>
                <div className="flex justify-between py-3 text-sm font-bold text-navy"><dt>الإجمالي النهائي</dt><dd className="tabular"><PhMoney value={cart.total ?? 0} strong /></dd></div>
              </dl>
              <div className="p-4 pt-0">
                <PhButton
                  as="link"
                  href={invalidRows.length === 0 ? "/pharmacist/purchase-cart/review" : "/pharmacist/medicines"}
                  variant={invalidRows.length === 0 ? "primary" : "outline"}
                  className="w-full"
                  aria-disabled={invalidRows.length > 0}
                >
                  {invalidRows.length === 0 ? "مراجعة الطلب" : "صحّح الأصناف أولًا"}
                  {invalidRows.length === 0 && <ArrowLeft className="size-4" />}
                </PhButton>
              </div>
            </PhPanel>
            <PhPanel title="معلومات الطلب">
              <ul className="space-y-2 p-4 text-[11px] leading-5 text-muted-foreground">
                <li>• المخزن: {warehouse?.nameAr ?? "—"}</li>
                <li>• المنطقة: {warehouse?.area ?? "—"}</li>
                <li>• رقم الطلب يُنشأ محليًا عند التأكيد.</li>
                <li>• لا توجد مدفوعات أو إرسال حقيقي.</li>
              </ul>
            </PhPanel>
          </div>
        </div>
      )}
    </>
  );
}
