"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Bell, ChevronLeft, Clock, Search, Truck } from "lucide-react";
import { AddressPicker, Logo, MedicineThumb, Page } from "@/components/maros";
import { categories, egp, getMedicine, getPharmacy, n, pharmacies } from "@/lib/data";
import { statusLabel, useStore } from "@/lib/store";

const LocationMap = dynamic(() => import("@/components/shared/LocationMap").then(m => ({ default: m.LocationMap })), { ssr: false, loading: () => <LocationMapSkeleton height="300px" /> });
const LocationMapSkeleton = dynamic(() => import("@/components/shared/LocationMap").then(m => ({ default: m.LocationMapSkeleton })), { ssr: false });

/** Home — ported from the reference template (src/routes/index.tsx). */
export function HomeScreen() {
  const { orders, ready, unreadCount } = useStore();
  const router = useRouter();

  const unread = unreadCount();

  const active = orders.find((o) => o.status !== "delivered");
  // Resolve ids first and drop any medicine no longer in the catalog so a
  // stale stored order can never crash the home screen.
  const recentMeds = Array.from(
    new Set(orders.flatMap((o) => o.lines.map((l) => l.offerId.split("-")[1] ?? ""))),
  )
    .map((id) => getMedicine(id))
    .filter(Boolean)
    .slice(0, 6)
    .map((m) => m.id);

  return (
    <>
      {/* Mobile top bar */}
      <div className="border-b bg-card md:hidden">
        <div className="flex items-center justify-between px-4 pt-3">
          <Logo />
          <Link
            href="/notifications"
            className="relative grid size-10 place-items-center rounded-md border"
            aria-label={unread > 0 ? `الإشعارات — ${n(unread)} تحديث جديد` : "الإشعارات"}
          >
            <Bell className="size-5 text-navy" />
            {unread > 0 && (
              <span className="tabular absolute -top-1 -end-1 grid min-w-4 place-items-center rounded-full bg-teal px-1 text-[10px] font-bold text-primary-foreground">
                {n(unread)}
              </span>
            )}
          </Link>
        </div>
        <div className="px-4 py-3">
          <AddressPicker />
        </div>
      </div>

      {/* Search hero */}
      <section className="border-b bg-card">
        <Page className="py-5 md:py-10">
          <h1 className="hidden text-3xl font-bold text-navy md:block">دواءك يوصلك من أقرب صيدلية</h1>
          <p className="mb-5 hidden text-muted-foreground md:block">قارن السعر ومعاد التوصيل قبل ما تطلب.</p>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const q = new FormData(event.currentTarget).get("q");
              router.push(`/search?q=${encodeURIComponent(String(q || ""))}`);
            }}
          >
            <label className="flex h-14 items-center gap-3 rounded-lg border-2 border-navy/15 bg-background px-4 focus-within:border-brand-blue md:max-w-2xl">
              <Search className="size-5 text-navy" />
              <input
                name="q"
                placeholder="بتدور على دواء إيه؟"
                className="h-full flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
                onFocus={() => window.innerWidth < 768 && router.push("/search")}
              />
            </label>
            <p className="mt-2 text-xs text-muted-foreground">ابحث باسم الدواء أو المادة الفعالة</p>
          </form>
        </Page>
      </section>

      <Page className="space-y-8">
        {/* Active order tracker */}
        {ready && active && (
          <Link href={`/orders/${active.id}`} className="surface flex items-center gap-4 border-teal/40 bg-soft-teal p-4">
            <span className="grid size-11 place-items-center rounded-md bg-teal text-primary-foreground">
              <Truck className="size-5" />
            </span>
            <span className="flex-1">
              <span className="block text-xs text-muted-foreground">
                طلب {active.id} · {getPharmacy(active.pharmacyId)?.name}
              </span>
              <span className="block font-bold text-navy">{statusLabel[active.status]}</span>
            </span>
            <span className="text-sm font-semibold text-accent-foreground">تتبع الطلب</span>
            <ChevronLeft className="size-4 text-accent-foreground" />
          </Link>
        )}
       {/* Pharmacies */}
        <section>
          <SectionHead title="صيدليات بتوصّل لعنوانك" />
          <LocationMap
            locations={pharmacies}
            height="300px"
            locationType="pharmacy"
            interactive={true}
            showUserLocation={false}
          />
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {pharmacies.map((p) => (
              <div key={p.id} className="surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-navy">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.area}</p>
                  </div>
                  <span className={p.open ? "text-xs font-semibold text-success" : "text-xs font-semibold text-muted-foreground"}>
                    {p.open ? "مفتوحة" : "مقفولة"}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-xs">
                  <div>
                    <dt className="text-muted-foreground">المسافة</dt>
                    <dd className="tabular font-semibold">{n(p.distanceKm)} كم</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">التوصيل</dt>
                    <dd className="tabular font-semibold">{egp(p.deliveryFee)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">المدة المتوقعة</dt>
                    <dd className="tabular font-semibold">{p.open ? `${n(p.etaMin[0])}–${n(p.etaMin[1])} د` : "—"}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </section>
        {/* Recently ordered */}
        {ready && recentMeds.length > 0 && (
          <section>
            <SectionHead title="طلبتها قبل كده" />
            <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-6 md:px-0">
              {recentMeds.map((id) => {
                const m = getMedicine(id);
                return (
                  <Link key={id} href={`/medicine/${id}`} className="surface w-36 shrink-0 p-3 md:w-auto">
                    <MedicineThumb id={id} className="size-10" />
                    <p className="mt-2 truncate text-sm font-bold text-navy">{m.nameAr}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {m.strength} · {m.pack}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

 

        {/* Categories */}
        <section>
          <SectionHead title="تصفّح حسب الفئة" />
          <div className="grid grid-cols-2 gap-2 md:grid-cols-6">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/search?cat=${c.id}`}
                className="surface flex h-14 items-center justify-between px-3 text-sm font-semibold text-navy hover:border-brand-blue/40"
              >
                {c.label}
                <ChevronLeft className="size-4 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </section>

        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="size-3.5" /> مدد التوصيل تقديرية وبتتأكد من الصيدلية بعد الطلب.
        </p>
      </Page>
    </>
  );
}

function SectionHead({ title }) {
  return <h2 className="mb-3 text-base font-bold text-navy md:text-lg">{title}</h2>;
}
