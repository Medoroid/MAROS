"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, Minus, Plus, Trash2 } from "lucide-react";
import { Btn, Empty, MedicineThumb, Page, PageTitle, RxBadge, StockBadge, Summary } from "@/components/maros";
import { egp, getMedicine, getOffer, getPharmacy, n } from "@/lib/data";
import { MAX_QTY, useStore } from "@/lib/store";

/** Cart — ported from the reference template (src/routes/cart.tsx) with the
 *  shared MAX_QTY limit and safe handling of invalid/missing items (§5B1). */
export function CartScreen() {
  const { cart, setQty, cartPharmacyId, cartTotals, addresses, selectedAddressId, ready } = useStore();
  const router = useRouter();

  const t = cartTotals();
  const p = cartPharmacyId ? getPharmacy(cartPharmacyId) : null;
  const addr = addresses.find((a) => a.id === selectedAddressId);
  const hasOut = cart.some((l) => getOffer(l.offerId)?.stock === "out");
  const hasMissing = cart.some((l) => !getOffer(l.offerId));

  if (!ready)
    return (
      <Page>
        <div className="h-40 animate-pulse rounded-lg bg-muted" />
      </Page>
    );

  if (cart.length === 0)
    return (
      <Page>
        <PageTitle title="السلة" />
        <Empty
          title="السلة فاضية"
          body="دوّر على الدواء اللي محتاجه وقارن عروض الصيدليات القريبة."
          action={
            <Link href="/search">
              <Btn>ابحث عن دواء</Btn>
            </Link>
          }
        />
      </Page>
    );

  return (
    <Page>
      <PageTitle title="السلة" />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3">
          <div className="surface bg-soft-blue p-3 text-sm">
            <b className="text-navy">من {p?.name ?? "صيدلية غير محددة"}</b>
            {p && (
              <span className="text-muted-foreground">
                {" "}
                · توصيل خلال {n(p.etaMin[0])}–{n(p.etaMin[1])} دقيقة (تقديري)
              </span>
            )}
          </div>

          {cart.map((l) => {
            const o = getOffer(l.offerId);
            if (!o) {
              // Item vanished from the catalog — handled safely with a remove action.
              return (
                <div key={l.offerId} className="surface flex items-center gap-3 p-4">
                  <div className="flex-1">
                    <p className="font-bold text-navy">منتج غير متاح</p>
                    <p className="text-xs text-muted-foreground">مش لاقيين المنتج ده في الكتالوج الحالي.</p>
                  </div>
                  <Btn variant="outline" className="h-9 px-3" onClick={() => setQty(l.offerId, 0)}>
                    <Trash2 className="size-4 text-destructive" /> شيله
                  </Btn>
                </div>
              );
            }
            const m = getMedicine(o.medicineId);
            return (
              <div key={l.offerId} className="surface flex gap-3 p-4">
                <MedicineThumb id={m.id} />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-navy">
                    {m.nameAr}{" "}
                    <span dir="ltr" className="text-sm">
                      {m.strength}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {m.form} · {m.pack} · {egp(o.price)} للعبوة
                  </p>
                  <div className="mt-1.5 flex gap-1.5">
                    {o.stock !== "in" && <StockBadge stock={o.stock} />}
                    {m.rx && <RxBadge />}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="flex items-center rounded-md border">
                      <button
                        className="grid size-9 place-items-center disabled:cursor-not-allowed disabled:opacity-40"
                        onClick={() => setQty(l.offerId, l.qty + 1)}
                        disabled={l.qty >= MAX_QTY}
                        aria-label="زيادة الكمية"
                      >
                        <Plus className="size-4" />
                      </button>
                      <span className="tabular w-8 text-center font-bold">{n(l.qty)}</span>
                      <button
                        className="grid size-9 place-items-center"
                        onClick={() => setQty(l.offerId, l.qty - 1)}
                        aria-label={l.qty === 1 ? "حذف المنتج" : "تقليل الكمية"}
                      >
                        {l.qty === 1 ? <Trash2 className="size-4 text-destructive" /> : <Minus className="size-4" />}
                      </button>
                    </div>
                    <span className="tabular font-bold text-navy">{egp(o.price * l.qty)}</span>
                  </div>
                  {l.qty >= MAX_QTY && (
                    <p className="mt-1 text-[11px] text-muted-foreground">الحد الأقصى {n(MAX_QTY)} علب من نفس الدواء.</p>
                  )}
                </div>
              </div>
            );
          })}

          <p className="text-xs text-muted-foreground">
            كل طلب بيتوصل من صيدلية واحدة برسوم توصيل واحدة. لو محتاج دواء من صيدلية تانية، اعمله في طلب منفصل.
          </p>
        </div>

        <aside className="surface h-fit space-y-4 p-5 lg:sticky lg:top-24">
          <Link href="/addresses" className="flex items-center gap-2 rounded-md border p-3 text-sm">
            <MapPin className="size-4 text-teal" />
            <span className="flex-1">
              {addr ? (
                <>
                  <b className="text-navy">{addr.label}</b> — {addr.street}
                </>
              ) : (
                <span className="text-warning">لسه مختارتش عنوان التوصيل</span>
              )}
            </span>
            <span className="text-xs font-semibold text-brand-blue">{addr ? "تغيير" : "اختيار"}</span>
          </Link>
          <Summary {...t} />
          {hasOut && (
            <p className="rounded-md bg-soft-error p-3 text-xs text-destructive">
              في دواء بقى غير متوفر. شيله من السلة عشان تكمل.
            </p>
          )}
          {hasMissing && (
            <p className="rounded-md bg-soft-error p-3 text-xs text-destructive">
              في منتج مش موجود دلوقتي. شيله من السلة عشان تكمل.
            </p>
          )}
          <Btn className="w-full" disabled={hasOut || hasMissing} onClick={() => router.push(addr ? "/checkout" : "/addresses")}>
            متابعة إتمام الطلب · {egp(t.total)}
          </Btn>
        </aside>
      </div>
    </Page>
  );
}
