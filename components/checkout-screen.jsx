"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Banknote, CreditCard, FileText, Loader2, MapPin, Store } from "lucide-react";
import { toast } from "sonner";
import { Btn, Empty, Page, PageTitle, Summary } from "@/components/maros";
import { egp, getMedicine, getOffer, getPharmacy, n } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Checkout — ported from the reference template (src/routes/checkout.tsx).
 *  Order creation is a LOCAL PROTOTYPE: no pharmacy acceptance, no stock
 *  reservation, no payment processing (PRD §12). */
export function CheckoutScreen() {
  const s = useStore();
  const router = useRouter();
  const [pay, setPay] = useState("cash");
  const [busy, setBusy] = useState(false);
  // State updates are async: a ref guard blocks two clicks in the same tick.
  const busyRef = useRef(false);

  const t = s.cartTotals();
  const p = s.cartPharmacyId ? getPharmacy(s.cartPharmacyId) : null;
  const addr = s.addresses.find((a) => a.id === s.selectedAddressId);
  const needsRx = s.cart.some((l) => {
    const o = getOffer(l.offerId);
    return o ? getMedicine(o.medicineId)?.rx : false;
  });
  const invalidLine = s.cart.some((l) => !getOffer(l.offerId));

  if (!s.ready)
    return (
      <Page>
        <div className="h-40 animate-pulse rounded-lg bg-muted" />
      </Page>
    );

  if (!s.cart.length)
    return (
      <Page>
        <PageTitle title="إتمام الطلب" back />
        {busy ? (
          <div className="h-40 animate-pulse rounded-lg bg-muted" />
        ) : (
          <Empty
            title="مفيش طلب لإتمامه"
            body="السلة فاضية."
            action={
              <Link href="/search">
                <Btn>ابحث عن دواء</Btn>
              </Link>
            }
          />
        )}
      </Page>
    );

  const confirm = async () => {
    if (busyRef.current || busy) return; // synchronous duplicate-submission guard
    if (!addr) return toast.error("اختار عنوان التوصيل الأول.");
    if (invalidLine) return toast.error("في منتج غير صالح في السلة — ارجع وشيله.");
    busyRef.current = true;
    setBusy(true);
    try {
      const o = await s.placeOrder(pay, false);
      toast.success("طلبك اتأكد محليًا واتبعت للتجهيز التجريبي", { description: `رقم الطلب ${o.id}` });
      router.push(`/orders/${o.id}?confirmed=true`);
    } catch {
      toast.error("الطلب ماتبعتش. جرّب تاني.");
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <Page>
      <PageTitle title="إتمام الطلب" back />
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <Block
            title="عنوان التوصيل"
            icon={MapPin}
            action={
              <Link href="/addresses" className="text-sm font-semibold text-brand-blue">
                تغيير
              </Link>
            }
          >
            {addr ? (
              <p className="text-sm">
                {addr.label} — {addr.street}، عمارة {addr.building}، الدور {addr.floor}، شقة {addr.apt}
                <span dir="ltr" className="block text-end text-muted-foreground">
                  {addr.phone}
                </span>
              </p>
            ) : (
              <Link href="/addresses/edit">
                <Btn variant="outline">إضافة عنوان</Btn>
              </Link>
            )}
          </Block>

          <Block title="الصيدلية" icon={Store}>
            <p className="text-sm">
              <b className="text-navy">{p?.name}</b> · {p?.area}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              الوصول المتوقع خلال {n(p?.etaMin[0])}–{n(p?.etaMin[1])} دقيقة بعد تأكيد الصيدلية
            </p>
            <ul className="mt-3 divide-y border-t text-sm">
              {s.cart.map((l) => {
                const o = getOffer(l.offerId);
                const m = o ? getMedicine(o.medicineId) : null;
                return (
                  <li key={l.offerId} className="flex justify-between py-2">
                    <span>
                      {n(l.qty)} × {m ? m.nameAr : "منتج غير متاح"}
                      {m && (
                        <span dir="ltr" className="text-muted-foreground">
                          {" "}
                          {m.strength}
                        </span>
                      )}
                    </span>
                    <span className="tabular">{egp((o?.price ?? 0) * l.qty)}</span>
                  </li>
                );
              })}
            </ul>
          </Block>

          {needsRx && (
            <div className="flex gap-3 rounded-lg border border-brand-blue/30 bg-soft-blue p-4 text-sm">
              <FileText className="size-5 shrink-0 text-brand-blue" />
              <p className="leading-relaxed text-navy">
                طلبك فيه دواء محتاج روشتة. بعد التأكيد هتطلب منك ترفع صورة الروشتة، والصيدلي هيراجعها قبل ما يبدأ
                التجهيز — إرسال الطلب وحده مش بيأكد إن الدواء هيتسلَّم.
              </p>
            </div>
          )}

          <Block title="طريقة الدفع" icon={Banknote}>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ["cash", "كاش عند الاستلام", Banknote],
                ["card_on_delivery", "كارت مع المندوب", CreditCard],
              ].map(([k, l, I]) => (
                <button
                  key={k}
                  onClick={() => setPay(k)}
                  aria-pressed={pay === k}
                  className={cn(
                    "flex h-12 items-center gap-2 rounded-md border px-3 text-sm font-semibold",
                    pay === k ? "border-teal bg-soft-teal text-accent-foreground ring-1 ring-teal" : "bg-card",
                  )}
                >
                  <I className="size-4" />
                  {l}
                </button>
              ))}
            </div>
          </Block>
        </div>

        <aside className="surface h-fit space-y-4 p-5 lg:sticky lg:top-24">
          <h2 className="font-bold text-navy">ملخص الطلب</h2>
          <Summary {...t} />
          <Btn className="w-full" disabled={busy || !addr} onClick={confirm}>
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" /> بنجهّز طلبك…
              </>
            ) : (
              `تأكيد الطلب · ${egp(t.total)}`
            )}
          </Btn>
          <p className="text-center text-xs text-muted-foreground">مش هيتم خصم أي مبلغ دلوقتي. الدفع عند الاستلام.</p>
        </aside>
      </div>
    </Page>
  );
}

function Block({ title, icon: I, action, children }) {
  return (
    <section className="surface p-4">
      <div className="mb-3 flex items-center gap-2">
        <I className="size-4 text-teal" />
        <h2 className="font-bold text-navy">{title}</h2>
        <div className="ms-auto">{action}</div>
      </div>
      {children}
    </section>
  );
}
