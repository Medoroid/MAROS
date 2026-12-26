"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2, Truck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Card, CardContent } from "@/components/ui";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui";
import { MedicineThumb } from "@/components/maros";
import { egp, n, patientService } from "@/lib/services/patient";

export default function CartClient() {
  const router = useRouter();
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyOffer, setBusyOffer] = useState(null);

  useEffect(() => {
    let active = true;
    patientService
      .getCart()
      .then((next) => active && setCart(next))
      .catch((error) => active && setLoadError(error.message || "تعذر تحميل السلة"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const changeQuantity = async (offerId, quantity) => {
    setBusyOffer(offerId);
    try {
      setCart(await patientService.updateCartItem(offerId, quantity));
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyOffer(null);
    }
  };

  const removeItem = async (offerId) => {
    setBusyOffer(offerId);
    try {
      setCart(await patientService.removeCartItem(offerId));
      toast.success("تم حذف الدواء من السلة");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusyOffer(null);
    }
  };

  const clearCart = async () => {
    if (!confirm("هل تريد إفراغ السلة بالكامل؟")) return;
    try {
      setCart(await patientService.clearCart());
      toast.success("تم إفراغ السلة");
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (loading) return <LoadingState message="جاري تحميل السلة..." />;
  if (loadError) return <ErrorState message={loadError} onRetry={() => window.location.reload()} />;

  if (!cart || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <EmptyState
          illustration="medicines"
          title="سلتك فارغة"
          description="أضف أدويتك من نتائج البحث أو من صفحة تفاصيل الدواء، ثم أكمل الطلب من هنا."
          action={{ label: "ابحث عن دواء", onClick: () => router.push("/patient/medicines"), variant: "primary" }}
        />
      </div>
    );
  }

  const pharmacy = cart.items[0]?.offer?.pharmacy;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">سلة المشتريات</h1>
          <p className="mt-1 text-sm text-muted-foreground">{n(cart.count)} قطعة من {pharmacy?.name || cart.pharmacy?.name || "الصيدلية المختارة"}</p>
        </div>
        <Button variant="outline" onClick={clearCart} className="gap-2 text-destructive">
          <Trash2 className="size-4" /> إفراغ السلة
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {cart.items.map(({ offer, quantity, lineTotal }) => (
            <Card key={offer.id}>
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <MedicineThumb id={offer.medicineId} name={offer.medicine?.name} />
                <div className="min-w-0 flex-1">
                  <Link href={`/patient/medicines/${offer.medicineId}`} className="font-bold text-navy hover:text-teal">
                    {offer.medicine?.nameAr}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {offer.medicine?.activeIngredient} • {offer.medicine?.strength}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-teal">{egp(offer.effectivePrice)} / علبة</p>
                </div>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center rounded-lg border">
                    <button
                      type="button"
                      aria-label="تقليل الكمية"
                      disabled={busyOffer === offer.id || quantity <= 1}
                      onClick={() => changeQuantity(offer.id, quantity - 1)}
                      className="grid size-9 place-items-center text-muted-foreground disabled:opacity-40"
                    >
                      <Minus className="size-4" />
                    </button>
                    <span className="tabular w-8 text-center text-sm font-bold">{n(quantity)}</span>
                    <button
                      type="button"
                      aria-label="زيادة الكمية"
                      disabled={busyOffer === offer.id || quantity >= Math.max(1, offer.availableQuantity)}
                      onClick={() => changeQuantity(offer.id, quantity + 1)}
                      className="grid size-9 place-items-center text-muted-foreground disabled:opacity-40"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                  <div className="min-w-20 text-end">
                    <p className="text-sm font-bold text-navy">{egp(lineTotal)}</p>
                    <button type="button" onClick={() => removeItem(offer.id)} className="mt-1 text-[11px] text-destructive hover:underline">
                      حذف
                    </button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardContent className="space-y-3 p-5">
              <h2 className="font-bold text-navy">ملخص الطلب</h2>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">المجموع الفرعي</span><span>{egp(cart.subtotal)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">رسوم التوصيل</span><span>{egp(cart.deliveryFee)}</span></div>
              <div className="flex justify-between border-t pt-3 text-base font-bold text-navy"><span>الإجمالي</span><span>{egp(cart.total)}</span></div>
              <Button className="w-full gap-2" onClick={() => router.push("/patient/checkout")}>
                <ShoppingBag className="size-4" /> متابعة الطلب
              </Button>
              <Button variant="outline" className="w-full gap-2" asChild>
                <Link href="/patient/medicines"><ArrowLeft className="size-4" /> مواصلة التسوق</Link>
              </Button>
            </CardContent>
          </Card>
          <div className="space-y-2 rounded-xl bg-muted/50 p-4 text-xs text-muted-foreground">
            <p className="flex items-center gap-2"><Truck className="size-4 text-teal" /> التوصيل من صيدلية واحدة فقط في كل طلب.</p>
            <p className="flex items-center gap-2"><ShieldCheck className="size-4 text-teal" /> الدفع عند الاستلام أو بالبطاقة مع المندوب.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
