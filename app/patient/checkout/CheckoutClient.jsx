"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, CreditCard, FileImage, MapPin, Plus, ShieldCheck, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Input, Textarea } from "@/components/ui";
import { Skeleton } from "@/components/ui";
import { egp, n } from "@/lib/data";
import { cn } from "@/lib/utils";
import { mockPatientService } from "@/services/mock/patient.service";

export default function CheckoutClient() {
  const router = useRouter();
  const fileRef = useRef(null);
  const submittingRef = useRef(false);
  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [notes, setNotes] = useState("");
  const [rxImageUrl, setRxImageUrl] = useState("");
  const [rxName, setRxName] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([mockPatientService.getCart(), mockPatientService.getAddresses()])
      .then(([nextCart, nextAddresses]) => {
        if (!active) return;
        if (!nextCart.items.length) {
          router.replace("/patient/cart");
          return;
        }
        setCart(nextCart);
        setAddresses(nextAddresses);
        setAddressId(nextAddresses.find((address) => address.isDefault)?.id || nextAddresses[0]?.id || "");
      })
      .catch(() => toast.error("تعذر تحميل بيانات الطلب"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [router]);

  const requiresRx = Boolean(cart?.items.some(({ offer }) => offer.medicine?.requiresPrescription));

  const pickPrescription = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("اختر صورة روشتة (PNG أو JPG)");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("حجم الصورة يجب أن يكون أقل من 2 ميجابايت");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setRxImageUrl(String(reader.result || ""));
      setRxName(file.name);
    };
    reader.onerror = () => toast.error("تعذر قراءة الصورة");
    reader.readAsDataURL(file);
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    if (!addressId) {
      toast.error("أضف عنوان توصيل أولاً");
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const order = await mockPatientService.createOrder({
        addressId,
        paymentMethod,
        rxImageUrl: rxImageUrl || undefined,
        notes: notes.trim() || undefined,
      });
      toast.success(`تم إنشاء الطلب ${order.orderNumber}`);
      router.push(`/patient/orders/${order.id}?created=1`);
      router.refresh();
    } catch (error) {
      toast.error(error.message || "تعذر إنشاء الطلب");
      submittingRef.current = false;
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <CheckoutSkeleton />;

  return (
    <form onSubmit={placeOrder} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">إتمام الطلب</h1>
          <p className="mt-1 text-sm text-muted-foreground">راجع العنوان وطريقة الدفع قبل تأكيد الطلب التجريبي.</p>
        </div>
        <Button type="button" variant="outline" asChild>
          <Link href="/patient/cart">العودة للسلة</Link>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2 text-base"><MapPin className="size-5 text-teal" /> عنوان التوصيل</CardTitle>
              <Button type="button" variant="ghost" size="sm" asChild>
                <Link href="/patient/addresses/new"><Plus className="size-4 me-1" /> عنوان جديد</Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {addresses.length === 0 && (
                <div className="rounded-lg border border-dashed p-5 text-center">
                  <p className="text-sm text-muted-foreground">لا يوجد عنوان توصيل محفوظ.</p>
                  <Button type="button" className="mt-3" asChild><Link href="/patient/addresses/new">إضافة عنوان</Link></Button>
                </div>
              )}
              {addresses.map((address) => (
                <label key={address.id} className={cn("flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors", addressId === address.id ? "border-teal bg-teal/5" : "hover:bg-muted/40")}>
                  <input type="radio" name="address" value={address.id} checked={addressId === address.id} onChange={() => setAddressId(address.id)} className="mt-1 accent-teal" />
                  <span className="flex-1 text-sm">
                    <span className="flex items-center gap-2 font-bold text-navy">{address.label}{address.isDefault && <span className="rounded bg-teal/10 px-1.5 py-0.5 text-[10px] text-teal">افتراضي</span>}</span>
                    <span className="mt-1 block text-muted-foreground">{address.street} — مبنى {address.building}{address.floor ? `، دور ${address.floor}` : ""}{address.apt ? `، شقة ${address.apt}` : ""}</span>
                    <span className="mt-1 block text-xs text-muted-foreground" dir="ltr">{address.phone}</span>
                  </span>
                </label>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">طريقة الدفع</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {[
                { id: "cash", label: "الدفع عند الاستلام", description: "ادفع نقداً للمندوب", icon: Banknote },
                { id: "card_on_delivery", label: "بطاقة عند الاستلام", description: "ماكينة الدفع مع المندوب", icon: CreditCard },
              ].map((method) => (
                <label key={method.id} className={cn("flex cursor-pointer gap-3 rounded-xl border p-4", paymentMethod === method.id ? "border-teal bg-teal/5" : "hover:bg-muted/40")}>
                  <input type="radio" name="payment" value={method.id} checked={paymentMethod === method.id} onChange={() => setPaymentMethod(method.id)} className="mt-1 accent-teal" />
                  <span>
                    <span className="flex items-center gap-2 text-sm font-bold text-navy"><method.icon className="size-4" /> {method.label}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">{method.description}</span>
                  </span>
                </label>
              ))}
            </CardContent>
          </Card>

          {requiresRx && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><FileImage className="size-5 text-teal" /> الروشتة الطبية</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm text-muted-foreground">يحتوي طلبك على دواء يستلزم روشتة. ارفع صورة توضيحية الآن أو أضفها لاحقاً من تفاصيل الطلب.</p>
                {rxImageUrl ? (
                  <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
                    <Image src={rxImageUrl} alt="معاينة الروشتة" width={56} height={56} unoptimized className="size-14 rounded object-cover" />
                    <span className="min-w-0 flex-1 truncate text-sm">{rxName}</span>
                    <button type="button" aria-label="إزالة الروشتة" onClick={() => { setRxImageUrl(""); setRxName(""); }} className="text-destructive"><X className="size-4" /></button>
                  </div>
                ) : (
                  <Button type="button" variant="outline" className="gap-2" onClick={() => fileRef.current?.click()}>
                    <Upload className="size-4" /> اختيار صورة الروشتة
                  </Button>
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickPrescription} />
                <p className="text-[11px] text-muted-foreground">صورة تجريبية فقط — تُحفظ محلياً في متصفحك ولا تُرسل إلى أي خادم.</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base">ملاحظات للمندوب</CardTitle></CardHeader>
            <CardContent>
              <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={240} placeholder="مثال: اتصل قبل الوصول، الدور الثالث." rows={3} />
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-bold text-navy">ملخص الطلب</h2>
              <div className="max-h-56 space-y-2 overflow-auto pe-1">
                {cart.items.map(({ offer, quantity }) => (
                  <div key={offer.id} className="flex justify-between gap-2 text-xs">
                    <span className="min-w-0 truncate text-muted-foreground">{offer.medicine?.nameAr} × {n(quantity)}</span>
                    <span className="whitespace-nowrap">{egp(offer.effectivePrice * quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between border-t pt-3 text-sm"><span className="text-muted-foreground">المجموع الفرعي</span><span>{egp(cart.subtotal)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">التوصيل</span><span>{egp(cart.deliveryFee)}</span></div>
              <div className="flex justify-between border-t pt-3 text-base font-bold text-navy"><span>الإجمالي</span><span>{egp(cart.total)}</span></div>
              <Button type="submit" className="w-full" disabled={submitting || !addresses.length}>
                {submitting ? "جارٍ تأكيد الطلب…" : "تأكيد الطلب"}
              </Button>
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><ShieldCheck className="size-3.5 text-teal" /> طلب تجريبي — لا يتم تحصيل أي مبالغ.</p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </form>
  );
}

function CheckoutSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-52" />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4"><Skeleton className="h-64" /><Skeleton className="h-40" /></div>
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}
