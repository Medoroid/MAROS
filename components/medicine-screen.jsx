"use client";

import Link from "next/link";
import { Heart, Info } from "lucide-react";
import { Btn, Empty, MedicineThumb, Page, PageTitle, RxBadge, StockBadge, useAddToCart } from "@/components/maros";
import { egp, getMedicine, getPharmacy, n, offersFor } from "@/lib/data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Medicine details — ported from the reference template
 *  (src/routes/medicine.$id.tsx). Invalid ids are rejected server-side via
 *  notFound(); only catalog data is shown (no medical claims, PRD §7/§4E). */
export function MedicineScreen({ id }) {
  const m = getMedicine(id);
  const { favorites, toggleFavorite, cartPharmacyId } = useStore();
  const { addOffer, dialog } = useAddToCart();

  if (!m) return null; // unreachable — the page server component calls notFound()

  const list = offersFor(m.id).sort((a, b) => getPharmacy(a.pharmacyId).etaMin[0] - getPharmacy(b.pharmacyId).etaMin[0]);
  const fav = favorites.includes(m.id);

  return (
    <Page>
      <PageTitle
        title="تفاصيل الدواء"
        back
        action={
          <button
            onClick={() => toggleFavorite(m.id)}
            className="grid size-9 place-items-center rounded-md border bg-card"
            aria-label={fav ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
            aria-pressed={fav}
          >
            <Heart className={cn("size-5", fav ? "fill-destructive text-destructive" : "text-muted-foreground")} />
          </button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className="surface h-fit p-5">
          <div className="flex gap-4">
            <MedicineThumb id={m.id} className="size-20 text-base" />
            <div>
              <h2 className="text-xl font-bold text-navy">{m.nameAr}</h2>
              <p dir="ltr" className="text-end text-sm font-semibold text-muted-foreground">
                {m.name} {m.strength}
              </p>
              <div className="mt-2">{m.rx && <RxBadge />}</div>
            </div>
          </div>
          <dl className="mt-5 divide-y text-sm">
            {[
              ["المادة الفعالة", m.ingredient],
              ["التركيز", m.strength],
              ["الشكل", m.form],
              ["العبوة", m.pack],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between py-2.5">
                <dt className="text-muted-foreground">{k}</dt>
                <dd dir="auto" className="font-semibold">
                  {v}
                </dd>
              </div>
            ))}
          </dl>
          {m.rx && (
            <p className="mt-4 flex gap-2 rounded-md bg-soft-blue p-3 text-xs leading-relaxed text-navy">
              <Info className="size-4 shrink-0 text-brand-blue" />
              الدواء ده محتاج روشتة. هتقدر ترفعها بعد الطلب، والصيدلي هيراجعها قبل التجهيز. الطلب مش هيتجهز غير بعد
              الموافقة.
            </p>
          )}
        </section>

        <section>
          <h2 className="mb-3 font-bold text-navy">قارن عروض الصيدليات</h2>
          {list.length === 0 ? (
            <Empty
              title="مفيش عروض متاحة دلوقتي"
              body="الدواء ده مش متوفر في أي صيدلية ضمن البيانات التجريبية. جرّب تبحث بالمادة الفعالة أو دواء تاني."
              action={
                <Link href="/search">
                  <Btn>ابحث عن دواء</Btn>
                </Link>
              }
            />
          ) : (
          <ul className="space-y-3">
            {list.map((o) => {
              const p = getPharmacy(o.pharmacyId);
              const disabled = !p.open || o.stock === "out";
              return (
                <li key={o.id} className={cn("surface p-4", cartPharmacyId === p.id && "border-teal")}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-navy">{p.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.area} ·{" "}
                        {p.open ? <span className="text-success">مفتوحة · {p.hours}</span> : "مقفولة دلوقتي"}
                      </p>
                    </div>
                    <span className="tabular text-lg font-bold text-navy">{egp(o.price)}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t pt-3 text-xs sm:grid-cols-4">
                    <div>
                      <span className="block text-muted-foreground">التوفر</span>
                      <StockBadge stock={o.stock} />
                    </div>
                    <div>
                      <span className="block text-muted-foreground">رسوم التوصيل</span>
                      <b className="tabular">{egp(p.deliveryFee)}</b>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">الوقت التقديري</span>
                      <b className="tabular">{p.open ? `${n(p.etaMin[0])}–${n(p.etaMin[1])} دقيقة` : "—"}</b>
                    </div>
                    <div>
                      <span className="block text-muted-foreground">المسافة</span>
                      <b className="tabular">{n(p.distanceKm)} كم</b>
                    </div>
                  </div>
                  <Btn variant={disabled ? "outline" : "teal"} disabled={disabled} className="mt-3 w-full" onClick={() => addOffer(o.id)}>
                    {!p.open ? "الصيدلية مقفولة" : o.stock === "out" ? "غير متوفر حاليًا" : `أضف للسلة من ${p.name}`}
                  </Btn>
                </li>
              );
            })}
          </ul>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            الأسعار والتوفر من بيانات الكتالوج التجريبي. الطلب كله بيتوصل من صيدلية واحدة.
          </p>
        </section>
      </div>
      {dialog}
    </Page>
  );
}
