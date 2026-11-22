"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MapPin } from "lucide-react";
import { toast } from "sonner";
import { Btn, Empty, Page, PageTitle } from "@/components/maros";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Address form — ported from the reference template (src/routes/addresses_.edit.tsx).
 *  GPS/geocoding is NOT available: entry is manual and the UI says so (PRD §4D/§12). */
const blank = { id: "", label: "المنزل", street: "", building: "", floor: "", apt: "", notes: "", phone: "" };

export function AddressEditScreen({ id }) {
  const { addresses, saveAddress, selectAddress, cart, ready } = useStore();
  const router = useRouter();
  const [a, setA] = useState(blank);
  const [err, setErr] = useState({});
  const [loaded, setLoaded] = useState(false);

  // Render-phase state adjustment (React-endorsed) instead of setState-in-effect.
  if (!loaded && ready) {
    if (id) {
      const f = addresses.find((x) => x.id === id);
      if (f) setA(f);
    }
    setLoaded(true);
  }

  const missing = Boolean(id) && ready && !addresses.some((x) => x.id === id);

  const set = (k) => (e) => setA({ ...a, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (a.street.trim().length < 4) er.street = "اكتب اسم الشارع والمنطقة";
    if (!a.building.trim()) er.building = "مطلوب";
    if (!/^01[0125]\d{8}$/.test(a.phone.replace(/\s/g, ""))) er.phone = "رقم موبايل مصري من ١١ رقم يبدأ بـ 01";
    setErr(er);
    if (Object.keys(er).length) return;
    const saved = { ...a, id: a.id || crypto.randomUUID() };
    saveAddress(saved);
    selectAddress(saved.id);
    toast.success("العنوان اتحفظ على الجهاز ده");
    router.push(cart.length ? "/checkout" : "/addresses");
  };

  if (!ready)
    return (
      <Page className="max-w-2xl">
        <div className="h-96 animate-pulse rounded-lg bg-muted" />
      </Page>
    );

  if (missing)
    return (
      <Page className="max-w-2xl">
        <PageTitle title="تعديل العنوان" back />
        <Empty
          title="العنوان ده مش موجود"
          body="يمكن اتحذف من الجهاز ده. اضف عنوان جديد بدلًا منه."
          action={
            <Link href="/addresses/edit">
              <Btn>عنوان جديد</Btn>
            </Link>
          }
        />
      </Page>
    );

  return (
    <Page className="max-w-2xl">
      <PageTitle title={id ? "تعديل العنوان" : "عنوان جديد"} back />
      <form onSubmit={submit} className="surface space-y-4 p-5">
        <div>
          <span className="mb-1.5 block text-sm font-semibold">نوع العنوان</span>
          <div className="flex gap-2">
            {["المنزل", "الشغل", "تاني"].map((l) => (
              <button
                type="button"
                key={l}
                onClick={() => setA({ ...a, label: l })}
                aria-pressed={a.label === l}
                className={cn(
                  "h-10 rounded-md border px-4 text-sm font-semibold",
                  a.label === l ? "border-navy bg-navy text-primary-foreground" : "bg-card",
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <Field label="الشارع والمنطقة" error={err.street}>
          <input className={inp} value={a.street} onChange={set("street")} placeholder="مثال: ١٢ شارع الأهرام، مصر الجديدة" />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="رقم العمارة" error={err.building}>
            <input className={inp} value={a.building} onChange={set("building")} />
          </Field>
          <Field label="الدور">
            <input className={inp} value={a.floor} onChange={set("floor")} />
          </Field>
          <Field label="الشقة">
            <input className={inp} value={a.apt} onChange={set("apt")} />
          </Field>
        </div>
        <Field label="رقم الموبايل للتواصل" error={err.phone}>
          <input dir="ltr" inputMode="tel" className={cn(inp, "text-end")} value={a.phone} onChange={set("phone")} placeholder="01xxxxxxxxx" />
        </Field>
        <Field label="تعليمات للمندوب (اختياري)">
          <textarea className={cn(inp, "h-20 py-2")} value={a.notes} onChange={set("notes")} placeholder="مثال: جنب صيدلية… / اتصل قبل ما توصل" />
        </Field>
        <p className="flex items-center gap-2 rounded-md bg-muted p-3 text-xs text-muted-foreground">
          <MapPin className="size-4 shrink-0" /> تحديد الموقع على الخريطة أو بالـ GPS مش متاح في النسخة دي — اكتب العنوان
          يدويًا.
        </p>
        <Btn type="submit" className="w-full">
          حفظ العنوان
        </Btn>
      </form>
    </Page>
  );
}

const inp = "h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus:border-brand-blue";
function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-destructive">{error}</span>}
    </label>
  );
}
