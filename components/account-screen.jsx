"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, ChevronLeft, Heart, MapPin, Package, RotateCcw, UserRound } from "lucide-react";
import { Btn, Page, PageTitle } from "@/components/maros";
import { useStore } from "@/lib/store";

const items = [
  { to: "/orders", label: "طلباتي", icon: Package },
  { to: "/addresses", label: "عناوين التوصيل", icon: MapPin },
  { to: "/favorites", label: "المفضلة", icon: Heart },
  { to: "/notifications", label: "الإشعارات", icon: Bell },
];

/** Account — ported from the reference template (src/routes/account.tsx).
 *  There is NO real authentication in this prototype: the page states that
 *  plainly instead of faking a signed-in profile (PRD §4I/§12). */
export function AccountScreen() {
  const router = useRouter();
  const { resetDemo } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <Page className="max-w-2xl">
      <PageTitle title="حسابي" />
      <div className="surface mb-4 p-4">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-soft-teal text-accent-foreground">
            <UserRound className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="font-bold text-navy">ضيف</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              مفيش تسجيل دخول حقيقي في النسخة دي — بياناتك محفوظة على الجهاز ده بس.
            </p>
          </div>
        </div>
        <Btn className="mt-4 w-full" onClick={() => router.push("/login")}>
          تسجيل الدخول <ChevronLeft className="size-4" />
        </Btn>
      </div>

      <ul className="surface divide-y p-0">
        {items.map((i) => (
          <li key={i.to}>
            <Link href={i.to} className="flex h-14 items-center gap-3 px-4 font-semibold text-navy hover:bg-muted">
              <i.icon className="size-5 text-teal" />
              <span className="flex-1">{i.label}</span>
              <ChevronLeft className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>

      <details className="surface mt-4 p-4 text-sm">
        <summary className="cursor-pointer font-bold text-navy">المساعدة والدعم</summary>
        <p className="mt-2 leading-relaxed text-muted-foreground">
          للطلب: ابحث عن الدواء، قارن عروض الصيدليات القريبة، وأضف للسلة، ثم أكمل بيانات التوصيل. لأي مشكلة في طلب
          موجود، افتحه من «طلباتي» وتابع حالته أو اتصل بالصيدلية من صفحة التفاصيل.
        </p>
      </details>
      <details className="surface mt-3 p-4 text-sm">
        <summary className="cursor-pointer font-bold text-navy">الخصوصية</summary>
        <p className="mt-2 leading-relaxed text-muted-foreground">
          في النسخة التجريبية دي كل بياناتك (السلة، العناوين، الطلبات) محفوظة في متصفحك على الجهاز ده فقط، ومش بتتبعت
          لأي خادم. مسح بيانات الموقع من المتصفح بيمسحها نهائيًا.
        </p>
      </details>

      {/* Explicit demo disclosure — every line states what is NOT real. */}
      <section className="surface mt-3 p-4 text-sm">
        <h2 className="font-bold text-navy">عن النسخة التجريبية (Demo)</h2>
        <ul className="mt-3 list-disc space-y-1.5 pe-5 leading-relaxed text-muted-foreground">
          <li>كل الأدوية والصيدليات والعناوين المعروضة بيانات تجريبية للمراجعة فقط.</li>
          <li>الأسعار ورسوم التوصيل والمسافات وأوقات الوصول أرقام تجريبية وليست عروضًا حقيقية.</li>
          <li>المخزون وحالات التوفر تجريبية ولا تعكس أي صيدلية حقيقية.</li>
          <li>الطلبات المسجّلة تجريبية — مفيش تأكيد صيدلية ولا تتبع مباشر.</li>
          <li>مفيش دفع حقيقي: «كاش» و«كارت مع المندوب» عرض توضيحي ولن يُخصم أي مبلغ.</li>
          <li>مفيش Backend متصل حاليًا — كل حاجة محفوظة في المتصفح ده بس.</li>
        </ul>
      </section>

      <section className="surface mt-3 p-4 text-sm">
        <h2 className="font-bold text-navy">إعادة ضبط بيانات العرض</h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">
          ترجع البيانات للتوزيعة الابتدائية (طلبات تجريبية، عناوين، مفضلة، وسلة فاضية). أي طلبات أو عناوين أضفتها بنفسك هتتم إزالتها.
        </p>
        {confirmReset ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-md bg-soft-error p-3 text-xs text-destructive">
            متأكد إنك عايز ترجّع بيانات العرض التجريبية؟
            <button onClick={resetDemo} className="rounded bg-destructive px-2 py-1 font-bold text-primary-foreground">
              تأكيد الإعادة
            </button>
            <button onClick={() => setConfirmReset(false)} className="rounded border px-2 py-1 font-semibold">
              إلغاء
            </button>
          </div>
        ) : (
          <Btn variant="outline" className="mt-3" onClick={() => setConfirmReset(true)}>
            <RotateCcw className="size-4" /> إعادة ضبط بيانات العرض التجريبي
          </Btn>
        )}
      </section>

      <p dir="ltr" className="mt-8 text-center font-brand text-xs text-muted-foreground">
        MAROS · Better Access · Better Care
      </p>
      <div className="mt-3 text-center">
        <Link href="/welcome" className="text-xs text-brand-blue">
          مقدمة MAROS
        </Link>
      </div>
    </Page>
  );
}
