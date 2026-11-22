"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Btn, Empty, MedicineThumb, Page, RxBadge, StockBadge, useAddToCart } from "@/components/maros";
import { categories, egp, getMedicine, getPharmacy, medicines, n, offers, searchMedicines } from "@/lib/data";
import { cn } from "@/lib/utils";

const sorts = [
  { k: "fast", l: "الأسرع توصيلًا" },
  { k: "near", l: "الأقرب" },
  { k: "price", l: "الأقل سعرًا" },
];

/** Search history lives in its own key — it must never alter maros-state-v1. */
const RECENT_KEY = "maros-recent-searches";
const POPULAR = ["m1", "m2", "m8", "m6", "m10", "m14"];

/** Search — ported from the reference template (src/routes/search.tsx).
 *  Query params: q, cat, sort (fast | near | price). */
export function SearchScreen() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const q = searchParams.get("q") ?? undefined;
  const cat = searchParams.get("cat") ?? undefined;
  const sortParam = searchParams.get("sort");
  const sort = ["fast", "near", "price"].includes(sortParam) ? sortParam : "fast";

  const [text, setText] = useState(q ?? "");
  const [prevQ, setPrevQ] = useState(q);
  const [onlyAvail, setOnlyAvail] = useState(true);
  const [recent, setRecent] = useState([]);
  const { addOffer, dialog } = useAddToCart();

  // Deferred read — the same hydration-safe pattern used by lib/store.jsx.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
        if (Array.isArray(raw)) setRecent(raw.filter((x) => typeof x === "string").slice(0, 5));
      } catch {
        // Ignore malformed history; the search still works normally.
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Keep the field in sync with the URL (suggestion click, back/forward) using
  // React's render-phase state adjustment instead of an effect.
  if (prevQ !== q) {
    setPrevQ(q);
    setText(q ?? "");
  }

  const suggestions = text && text !== q ? searchMedicines(text).slice(0, 6) : [];

  const results = useMemo(() => {
    const matched = q ? searchMedicines(q) : cat ? medicines.filter((m) => m.category === cat) : [];
    const ids = new Set(matched.map((m) => m.id));
    let list = offers.filter((o) => ids.has(o.medicineId) && getPharmacy(o.pharmacyId).open);
    if (onlyAvail) list = list.filter((o) => o.stock !== "out");
    const key = (o) => {
      const p = getPharmacy(o.pharmacyId);
      return sort === "price" ? o.price : sort === "near" ? p.distanceKm : p.etaMin[0];
    };
    return list.sort((a, b) => key(a) - key(b));
  }, [q, cat, sort, onlyAvail]);

  const submit = (value) => {
    const p = new URLSearchParams();
    if (value) p.set("q", value);
    p.set("sort", sort);
    if (value) {
      const next = [value, ...recent.filter((x) => x !== value)].slice(0, 5);
      setRecent(next);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        // Private mode / blocked storage — history is a convenience only.
      }
    }
    router.push(`/search?${p.toString()}`);
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      // Ignore blocked storage.
    }
  };

  const changeSort = (key) => {
    const p = new URLSearchParams(searchParams);
    if (q) p.set("q", q);
    if (cat) p.set("cat", cat);
    p.set("sort", key);
    router.push(`/search?${p.toString()}`);
  };

  const catLabel = categories.find((c) => c.id === cat)?.label;

  return (
    <Page>
      <h1 className="sr-only">البحث عن الأدوية</h1>
      <form onSubmit={(e) => { e.preventDefault(); submit(text); }} className="relative md:max-w-2xl">
        <label className="flex h-12 items-center gap-3 rounded-lg border-2 border-navy/15 bg-card px-4 focus-within:border-brand-blue">
          <Search className="size-5 text-navy" />
          <input
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="بتدور على دواء إيه؟"
            className="h-full flex-1 bg-transparent outline-none"
          />
          {text && (
            <button type="button" onClick={() => { setText(""); submit(""); }} aria-label="مسح">
              <X className="size-4 text-muted-foreground" />
            </button>
          )}
        </label>

        {suggestions.length > 0 && (
          <ul className="surface absolute inset-x-0 top-14 z-20 divide-y overflow-hidden p-0">
            {suggestions.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => submit(m.nameAr)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-start hover:bg-muted"
                >
                  <Search className="size-4 text-muted-foreground" />
                  <span className="flex-1">
                    <span className="font-semibold text-navy">{m.nameAr}</span>{" "}
                    <span dir="ltr" className="text-xs text-muted-foreground">
                      {m.name} {m.strength}
                    </span>
                  </span>
                  <span dir="ltr" className="text-xs text-muted-foreground">
                    {m.ingredient}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </form>

      {!q && !cat ? (
        <div className="mt-6">
          <h2 className="mb-3 text-sm font-bold text-navy">تصفّح حسب الفئة</h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/search?cat=${c.id}`}
                className="rounded-md border bg-card px-3 py-2 text-sm font-semibold text-navy"
              >
                {c.label}
              </Link>
            ))}
          </div>
          {recent.length > 0 && (
            <div className="mt-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-navy">آخر عمليات البحث</h2>
                <button onClick={clearRecent} className="text-xs font-semibold text-brand-blue">
                  مسح
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => submit(term)}
                    className="rounded-full border bg-card px-3 py-1.5 text-sm text-navy hover:border-brand-blue/40"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="mt-6">
            <h2 className="mb-3 text-sm font-bold text-navy">أدوية شائعة</h2>
            <div className="flex flex-wrap gap-2">
              {POPULAR.map((id) => {
                const m = getMedicine(id);
                if (!m) return null;
                return (
                  <Link
                    key={id}
                    href={`/medicine/${id}`}
                    className="rounded-md border bg-card px-3 py-2 text-sm font-semibold text-navy hover:border-brand-blue/40"
                  >
                    {m.nameAr}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {sorts.map((s) => (
              <button
                key={s.k}
                onClick={() => changeSort(s.k)}
                className={cn(
                  "h-9 rounded-md border px-3 text-sm font-semibold",
                  sort === s.k ? "border-navy bg-navy text-primary-foreground" : "bg-card text-navy",
                )}
              >
                {s.l}
              </button>
            ))}
            <label className="flex h-9 items-center gap-2 rounded-md border bg-card px-3 text-sm font-semibold text-navy">
              <input type="checkbox" checked={onlyAvail} onChange={(e) => setOnlyAvail(e.target.checked)} className="accent-teal" />{" "}
              المتوفر فقط
            </label>
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            {n(results.length)} عرض {q ? `لـ "${q}"` : `في ${catLabel}`}
          </p>

          {results.length === 0 ? (
            <div className="mt-4">
              <Empty
                title="مفيش عروض متاحة دلوقتي"
                body="جرّب اسم تاني أو المادة الفعالة، أو شيل فلتر التوفر عشان تشوف الصيدليات اللي الدواء خلص عندها."
              />
            </div>
          ) : (
            <ul className="mt-3 grid gap-3 lg:grid-cols-2">
              {results.map((o) => {
                const m = getMedicine(o.medicineId);
                const p = getPharmacy(o.pharmacyId);
                return (
                  <li key={o.id} className="surface flex gap-3 p-4">
                    <MedicineThumb id={m.id} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/medicine/${m.id}`} className="font-bold text-navy hover:underline">
                        {m.nameAr}{" "}
                        <span dir="ltr" className="text-sm font-semibold">
                          {m.strength}
                        </span>
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {m.form} · {m.pack} · <span dir="ltr">{m.ingredient}</span>
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <StockBadge stock={o.stock} />
                        {m.rx && <RxBadge />}
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {p.name} · {n(p.distanceKm)} كم · توصيل {egp(p.deliveryFee)} · {n(p.etaMin[0])}–{n(p.etaMin[1])} دقيقة
                        (تقديري)
                      </p>
                    </div>
                    <div className="flex flex-col items-end justify-between gap-2">
                      <span className="tabular text-base font-bold text-navy">{egp(o.price)}</span>
                      <Btn variant="teal" className="h-9 px-3" disabled={o.stock === "out"} onClick={() => addOffer(o.id)}>
                        أضف
                      </Btn>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {dialog}
    </Page>
  );
}
