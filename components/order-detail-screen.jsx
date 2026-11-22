"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Copy, FileText, MapPin, Phone, RotateCcw, Store } from "lucide-react";
import { toast } from "sonner";
import { Btn, Empty, Page, PageTitle, Summary } from "@/components/maros";
import { egp, getMedicine, getOffer, getPharmacy, n } from "@/lib/data";
import { MAX_QTY, statusLabel, statusSteps, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const timeFmt = new Intl.DateTimeFormat("ar-EG", { hour: "numeric", minute: "2-digit" });
const dateFmt = new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });

/** Order tracking — ported from the reference template (src/routes/orders_.$id.tsx).
 *  Item lines and prices come from the order's own snapshot; the timeline shows
 *  only known statuses (no fabricated per-step timestamps). */
export function OrderDetailScreen({ id, confirmed }) {
  const s = useStore();
  const router = useRouter();
  const o = s.orders.find((x) => x.id === id);

  if (!s.ready)
    return (
      <Page>
        <div className="h-40 animate-pulse rounded-lg bg-muted" />
      </Page>
    );

  if (!o)
    return (
      <Page className="max-w-4xl">
        <PageTitle title="تفاصيل الطلب" back />
        <Empty
          title="الطلب ده مش موجود"
          body="ممكن يكون الرقم غلط أو الطلب اتحذف من الجهاز ده."
          action={
            <Link href="/orders">
              <Btn>طلباتي</Btn>
            </Link>
          }
        />
      </Page>
    );

  const p = getPharmacy(o.pharmacyId);
  const idx = statusSteps.findIndex((x) => x.key === o.status);
  const eta = new Date(new Date(o.createdAt).getTime() + p.etaMin[1] * 60000);

  const reorder = () => {
    let added = 0,
      skipped = 0,
      changed = 0;
    if (s.cartPharmacyId && s.cartPharmacyId !== o.pharmacyId) {
      toast.error("فضّي السلة الأول — فيها طلب من صيدلية تانية.");
      return;
    }
    o.lines.forEach((l) => {
      const cur = getOffer(l.offerId);
      if (!cur || cur.stock === "out" || !p.open) {
        skipped++;
        return;
      }
      if (cur.price !== o.prices[l.offerId]) changed++;
      const target = Math.min(l.qty, MAX_QTY);
      for (let i = 0; i < target; i++) s.add(l.offerId);
      added++;
    });
    if (!added) {
      toast.error("المنتجات دي مش متوفرة دلوقتي في الصيدلية.");
      return;
    }
    toast.success(
      `اتضاف ${n(added)} منتج بالأسعار الحالية${skipped ? ` · ${n(skipped)} غير متوفر` : ""}${
        changed ? ` · ${n(changed)} سعره اتغير` : ""
      }`,
    );
    router.push("/cart");
  };

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(o.id);
      toast.success("رقم الطلب اتنسخ");
    } catch {
      toast.error("مقدرناش ننسخ الرقم — انسخه يدويًا.");
    }
  };

  return (
    <Page className="max-w-4xl">
      <PageTitle
        title={`طلب ${o.id}`}
        back
        action={
          <button
            onClick={copyId}
            className="grid size-9 place-items-center rounded-md border bg-card"
            aria-label="نسخ رقم الطلب"
          >
            <Copy className="size-4" />
          </button>
        }
      />
      {confirmed && (
        <div className="surface mb-5 flex gap-3 border-success/40 p-4">
          <CheckCircle2 className="size-6 shrink-0 text-success" />
          <div>
            <p className="font-bold text-navy">طلبك اتسجّل</p>
            <p className="text-sm text-muted-foreground">
              رقم الطلب <b dir="ltr">{o.id}</b> · اتسجّل لـ {p.name} في النسخة التجريبية. مفيش تأكيد حقيقي من
              الصيدلية لحد دلوقتي.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-[1.3fr_1fr]">
        <section className="surface p-5">
          <p className="text-xs text-muted-foreground">الحالة الحالية</p>
          <p className="text-xl font-bold text-navy">{statusLabel[o.status]}</p>
          <p className="mt-1 text-xs text-muted-foreground">اتعمل يوم {dateFmt.format(new Date(o.createdAt))}</p>
          {o.status !== "delivered" && o.status !== "awaiting_rx" && (
            <p className="mt-1 text-sm text-muted-foreground">
              الوصول المتوقع قبل <b className="tabular text-navy">{timeFmt.format(eta)}</b>{" "}
              <span className="text-xs">(تقديري، هيتأكد لما الطلب يخرج للتوصيل)</span>
            </p>
          )}

          {o.status === "awaiting_rx" && (
            <div className="mt-4 rounded-md bg-soft-blue p-4 text-sm text-navy">
              <p className="flex items-center gap-2 font-bold">
                <FileText className="size-4 text-brand-blue" />{" "}
                {o.rxUploaded ? "تم اختيار صورة الروشتة" : "مطلوب صورة الروشتة"}
              </p>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {o.rxUploaded
                  ? "الصورة محفوظة على الجهاز ده بس — مفيش صيدلي استلمها في النسخة التجريبية."
                  : "الصيدلية مش هتجهز الطلب غير بعد مراجعة الروشتة."}
              </p>
              {!o.rxUploaded && (
                <Link href={`/prescription/${o.id}`}>
                  <Btn className="mt-3">ارفع الروشتة</Btn>
                </Link>
              )}
            </div>
          )}

          <ol className="mt-6 space-y-0">
            {statusSteps.map((st, i) => {
              const done = idx >= 0 && i <= idx;
              return (
                <li key={st.key} className="relative flex gap-3 pb-6 last:pb-0">
                  {i < statusSteps.length - 1 && (
                    <span className={cn("absolute start-[11px] top-6 h-full w-0.5", idx > i ? "bg-teal" : "bg-border")} />
                  )}
                  <span
                    className={cn(
                      "relative z-10 grid size-6 place-items-center rounded-full border-2",
                      done ? "border-teal bg-teal text-primary-foreground" : "border-border bg-card",
                    )}
                  >
                    {done && <Check className="size-3.5" />}
                  </span>
                  <span className={cn("text-sm", i === idx ? "font-bold text-navy" : done ? "text-foreground" : "text-muted-foreground")}>
                    {st.label}
                  </span>
                </li>
              );
            })}
          </ol>
          {o.status !== "delivered" && !(o.status === "awaiting_rx" && !o.rxUploaded) && (
            <button
              onClick={() => s.advanceStatus(o.id)}
              className="mt-4 w-full rounded-md border border-dashed py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
            >
              نموذج تجريبي: تحريك الطلب للحالة التالية
            </button>
          )}
          <p className="mt-3 rounded-md bg-muted p-3 text-xs text-muted-foreground">
            موقع المندوب على الخريطة هيظهر هنا لما الطلب يخرج للتوصيل ويكون التتبع المباشر متاح.
          </p>
        </section>

        <div className="space-y-4">
          <section className="surface p-4 text-sm">
            <p className="mb-2 flex items-center gap-2 font-bold text-navy">
              <Store className="size-4 text-teal" />
              {p.name}
            </p>
            <p className="text-muted-foreground">{p.area}</p>
            <a href="tel:19000" className="mt-3 inline-flex items-center gap-2 font-semibold text-brand-blue">
              <Phone className="size-4" /> اتصل بالصيدلية
            </a>
          </section>
          <section className="surface p-4 text-sm">
            <p className="mb-2 flex items-center gap-2 font-bold text-navy">
              <MapPin className="size-4 text-teal" />
              {o.address.label}
            </p>
            <p className="text-muted-foreground">
              {o.address.street}، عمارة {o.address.building}، الدور {o.address.floor}، شقة {o.address.apt}
            </p>
          </section>
          <section className="surface p-4">
            <ul className="mb-3 divide-y text-sm">
              {o.lines.map((l) => {
                const offer = getOffer(l.offerId);
                const m = offer ? getMedicine(offer.medicineId) : null;
                return (
                  <li key={l.offerId} className="flex justify-between py-2">
                    <span>
                      {n(l.qty)} × {m ? m.nameAr : "منتج غير متاح"}
                    </span>
                    <span className="tabular">{egp((o.prices[l.offerId] ?? 0) * l.qty)}</span>
                  </li>
                );
              })}
            </ul>
            <Summary subtotal={o.subtotal} fee={o.fee} total={o.total} />
            <p className="mt-2 text-xs text-muted-foreground">الدفع: {o.payment === "cash" ? "كاش عند الاستلام" : "كارت مع المندوب"}</p>
          </section>
          {o.status === "delivered" && (
            <Btn variant="outline" className="w-full" onClick={reorder}>
              <RotateCcw className="size-4" /> اطلب تاني بالأسعار الحالية
            </Btn>
          )}
        </div>
      </div>
    </Page>
  );
}
