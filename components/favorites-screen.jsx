"use client";

import Link from "next/link";
import { Btn, Empty, MedicineThumb, Page, PageTitle, RxBadge, useAddToCart } from "@/components/maros";
import { bestOfferFor, egp, getMedicine } from "@/lib/data";
import { useStore } from "@/lib/store";

/** Favorites — ported from the reference template (src/routes/favorites.tsx)
 *  plus a quick-add action that uses the best currently-addable offer. */
export function FavoritesScreen() {
  const { favorites, ready } = useStore();
  const { addOffer, dialog } = useAddToCart();

  if (!ready)
    return (
      <Page className="max-w-3xl">
        <div className="h-40 animate-pulse rounded-lg bg-muted" />
      </Page>
    );

  return (
    <Page className="max-w-3xl">
      <PageTitle title="المفضلة" back />
      {favorites.length === 0 ? (
        <Empty
          title="مفيش أدوية في المفضلة"
          body="اضغط على علامة القلب في صفحة أي دواء عشان تحفظه هنا."
          action={
            <Link href="/search">
              <Btn>ابحث عن دواء</Btn>
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {favorites.map((id) => {
            const m = getMedicine(id);
            if (!m) return null; // removed from catalog — skipped safely
            const best = bestOfferFor(id);
            return (
              <li key={id} className="surface flex items-center gap-3 p-4">
                <Link href={`/medicine/${id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <MedicineThumb id={id} />
                  <span className="min-w-0 flex-1">
                    <b className="block text-navy">{m.nameAr}</b>
                    <span className="block text-xs text-muted-foreground">
                      {m.strength} · {m.pack}
                    </span>
                    {best && <span className="tabular mt-0.5 block text-xs font-semibold text-navy">من {egp(best.price)}</span>}
                  </span>
                </Link>
                {m.rx && <RxBadge />}
                <Btn variant="teal" className="h-9 shrink-0 px-3" disabled={!best} onClick={() => addOffer(best.id)}>
                  {best ? "أضف" : "غير متوفر"}
                </Btn>
              </li>
            );
          })}
        </ul>
      )}
      {dialog}
    </Page>
  );
}
