"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { PhBadge, PhButton, PhEmpty, PhField, PhMoney, PhNotice, PhPageHead, PhPanel, PhTable, PhTextarea } from "./ui";
import { formatCount } from "@/lib/pharmacist/utils/pricing";
import { validateCartItem } from "@/lib/pharmacist/utils/validation";

export function PurchaseReviewScreen() {
  const router = useRouter();
  const { service, cart, refreshCart, refreshNotifications } = usePharmacist();
  const profile = useAsyncData(() => service.getProfile(), "review-profile");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const rows = cart.rows ?? [];
  const warehouse = rows[0]?.offer?.warehouse ?? null;
  const invalid = rows.some((r) => !validateCartItem(r.offer, r.quantity).ok || r.offer?.warehouse?.isActive === false);

  async function confirm() {
    if (busyRef.current) return;
    if (rows.length === 0 || invalid) {
      toast.error("السلة فارغة أو تحتوي أصنافًا غير صالحة.");
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      const order = await service.createPurchaseOrder({
        items: rows.map((r) => ({ offerId: r.offer.id, quantity: r.quantity })),
        notes,
      });
      await Promise.all([refreshCart(), refreshNotifications()]);
      toast.success(`تم إنشاء طلب التوريد ${order.orderNumber} محليًا.`);
      router.push(`/pharmacist/order-success/${order.id}`);
    } catch (err) {
      toast.error(err?.message ?? "تعذّر إنشاء الطلب.");
      busyRef.current = false;
      setBusy(false);
    }
  }

  if (rows.length === 0) {
    return (
      <>
        <PhPageHead title="مراجعة طلب التوريد" breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "سلة التوريد", href: "/pharmacist/purchase-cart" }, { label: "المراجعة" }]} />
        <PhEmpty title="لا يوجد طلب لمراجعته" body="أضف أصنافًا إلى سلة التوريد أولًا." action={<PhButton as="link" href="/pharmacist/medicines">بحث الأدوية</PhButton>} />
      </>
    );
  }

  return (
    <>
      <PhPageHead
        title="مراجعة طلب التوريد"
        subtitle="تحقق من البيانات قبل التأكيد — الإنشاء محلي بالكامل ولا يُرسل إلى أي مخزن."
        breadcrumbs={[
          { label: "بوابة الصيدلي", href: "/pharmacist/dashboard" },
          { label: "سلة التوريد", href: "/pharmacist/purchase-cart" },
          { label: "المراجعة" },
        ]}
        action={<Link href="/pharmacist/purchase-cart" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><ArrowLeft className="size-3" /> تعديل السلة</Link>}
      />

      <div className="grid gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <PhPanel title="الأصناف" subtitle={`${formatCount(rows.length)} أصناف من مخزن واحد`}>
            <PhTable headers={["الدواء", "سعر الوحدة", "الكمية", "الخصم", "المجموع بعد الخصم"]}>
              {rows.map((r) => (
                <tr key={r.offer.id}>
                  <td className="px-3 py-3">
                    <span className="block font-bold text-navy">{r.offer.medicine?.nameAr}</span>
                    <span className="block text-[11px] text-muted-foreground">{r.offer.medicine?.packSize}</span>
                  </td>
                  <td className="px-3 py-3"><PhMoney value={r.offer.price} /></td>
                  <td className="tabular px-3 py-3">{formatCount(r.quantity)}</td>
                  <td className="px-3 py-3">{r.offer.discountPercentage ? <PhBadge tone="teal">{r.offer.discountPercentage}%</PhBadge> : "—"}</td>
                  <td className="px-3 py-3"><PhMoney value={r.line?.lineTotal ?? 0} strong /></td>
                </tr>
              ))}
            </PhTable>
          </PhPanel>

          <PhPanel title="ملاحظات الطلب">
            <div className="p-4">
              <PhField label="ملاحظة داخلية (اختيارية)" hint="تُحفظ مع الطلب في المتصفح فقط.">
                <PhTextarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: يرجى مراجعة الكمية قبل التجهيز"
                  maxLength={500}
                />
              </PhField>
            </div>
          </PhPanel>
        </div>

        <div className="space-y-5">
          <PhPanel title="الطرفان">
            <dl className="divide-y px-4 py-2 text-xs">
              <div className="py-2.5"><dt className="text-muted-foreground">المخزن</dt><dd className="mt-0.5 font-bold text-navy">{warehouse?.nameAr}</dd><dd className="text-[11px] text-muted-foreground">{warehouse?.area} · {warehouse?.phone}</dd></div>
              <div className="py-2.5"><dt className="text-muted-foreground">الصيدلية</dt><dd className="mt-0.5 font-bold text-navy">{profile.data?.name}</dd><dd className="text-[11px] text-muted-foreground">{profile.data?.pharmacistName}</dd></div>
              <div className="py-2.5"><dt className="text-muted-foreground">رقم الترخيص</dt><dd className="tabular font-semibold">{profile.data?.licenseNumber}</dd></div>
            </dl>
          </PhPanel>

          <PhPanel title="الحساب">
            <dl className="divide-y px-4 py-2 text-xs">
              <div className="flex justify-between py-2.5"><dt className="text-muted-foreground">المجموع قبل الخصم</dt><dd className="tabular"><PhMoney value={cart.subtotal ?? 0} /></dd></div>
              <div className="flex justify-between py-2.5"><dt className="text-muted-foreground">الخصم</dt><dd className="tabular text-success">− <PhMoney value={cart.discountTotal ?? 0} /></dd></div>
              <div className="flex justify-between py-3 text-sm font-bold text-navy"><dt>الإجمالي النهائي</dt><dd className="tabular"><PhMoney value={cart.total ?? 0} strong /></dd></div>
            </dl>
          </PhPanel>

          <PhNotice tone="warning">
            بالتأكيد سيتم إنشاء طلب تجريبي برقم محلي وحالة «قيد الانتظار». لا يوجد اتصال بالمخزن ولا دفع إلكتروني.
          </PhNotice>

          <PhButton onClick={confirm} disabled={busy || invalid} className="w-full" size="lg">
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
            {busy ? "جاري إنشاء الطلب…" : "تأكيد وإنشاء الطلب"}
          </PhButton>
          {invalid && <p role="alert" className="text-center text-xs font-semibold text-destructive">صحّح الأصناف غير الصالحة قبل التأكيد.</p>}
        </div>
      </div>
    </>
  );
}
