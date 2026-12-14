"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle, Clock, FileImage, MapPin, PackageCheck, RotateCcw, Truck, Upload, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Badge, Skeleton } from "@/components/ui";
import { MedicineThumb } from "@/components/maros";
import { egp, n } from "@/lib/data";
import { cn } from "@/lib/utils";
import { statusMeta } from "@/lib/patient-orders/status";
import { mockPatientService } from "@/services/mock/patient.service";

const STEPS = [
  { status: "received", label: "تم الاستلام", icon: Clock },
  { status: "preparing", label: "قيد التجهيز", icon: PackageCheck },
  { status: "out", label: "خرج للتوصيل", icon: Truck },
  { status: "delivered", label: "تم التسليم", icon: CheckCircle2 },
];

const PAYMENT_LABELS = { cash: "الدفع عند الاستلام", card_on_delivery: "بطاقة عند الاستلام" };

export default function OrderDetailsClient() {
  const params = useParams();
  const router = useRouter();
  const fileRef = useRef(null);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadOrder = async () => {
    const next = await mockPatientService.getOrderDetails(params.id);
    setOrder(next);
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    mockPatientService
      .getOrderDetails(params.id)
      .then((next) => active && setOrder(next))
      .catch(() => active && toast.error("تعذر تحميل تفاصيل الطلب"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [params.id]);

  const cancelOrder = async () => {
    if (!confirm("هل تريد إلغاء الطلب؟ لا يمكن التراجع بعد الإلغاء.")) return;
    setBusy(true);
    try {
      await mockPatientService.cancelOrder(order.id);
      await loadOrder();
      toast.success("تم إلغاء الطلب");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const uploadPrescription = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("اختر صورة روشتة");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      setBusy(true);
      try {
        await mockPatientService.uploadPrescription(order.id, String(reader.result || ""));
        await loadOrder();
        toast.success("تم حفظ صورة الروشتة تجريبياً");
      } catch (error) {
        toast.error(error.message);
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const reorder = async () => {
    setBusy(true);
    try {
      await mockPatientService.clearCart();
      for (const item of order.items || []) {
        if (!item.offerId) continue;
        await mockPatientService.addToCart(item.offerId, item.quantity || 1);
      }
      toast.success("تمت إضافة أصناف الطلب إلى السلة");
      router.push("/patient/cart");
    } catch (error) {
      toast.error(error.message || "تعذر إعادة الطلب");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <OrderDetailsSkeleton />;

  if (!order) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <XCircle className="mx-auto size-14 text-destructive" />
        <h1 className="mt-4 text-xl font-bold text-navy">الطلب غير موجود</h1>
        <p className="mt-2 text-sm text-muted-foreground">قد يكون الطلب محذوفاً أو غير تابع لهذا الحساب التجريبي.</p>
        <Button className="mt-5" asChild><Link href="/patient/orders">العودة للطلبات</Link></Button>
      </div>
    );
  }

  const meta = statusMeta(order.status);
  const cancelled = ["cancelled", "rejected"].includes(order.status);
  const activeStep = STEPS.findIndex((step) => step.status === order.status);
  const currentStep = order.status === "awaiting_rx" ? -1 : activeStep;
  const canCancel = ["awaiting_rx", "received"].includes(order.status);
  const showRx = order.requiresPrescription || order.rxUploaded;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Button variant="ghost" size="sm" asChild className="mb-2 gap-1 px-1">
            <Link href="/patient/orders"><ArrowLeft className="size-4" /> كل الطلبات</Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-navy" dir="ltr">{order.orderNumber}</h1>
            <Badge variant={meta.variant}>{meta.label}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">تم الإنشاء في {new Date(order.createdAt).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" })}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={reorder} disabled={busy} className="gap-2"><RotateCcw className="size-4" /> إعادة الطلب</Button>
          {canCancel && <Button variant="destructive" onClick={cancelOrder} disabled={busy}>إلغاء الطلب</Button>}
        </div>
      </div>

      <Card>
        <CardContent className="p-5">
          {cancelled ? (
            <div className="flex items-center gap-3 rounded-xl bg-destructive/10 p-4 text-destructive">
              <XCircle className="size-8" />
              <div><p className="font-bold">{meta.label}</p><p className="text-sm">{order.statusHistory?.at(-1)?.note || "تم إيقاف هذا الطلب."}</p></div>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-1">
              {STEPS.map((step, index) => {
                const done = currentStep >= index;
                return (
                  <div key={step.status} className="relative flex flex-col items-center text-center">
                    {index > 0 && <span className={cn("absolute end-1/2 top-4 h-0.5 w-full", currentStep >= index ? "bg-teal" : "bg-border")} />}
                    <span className={cn("relative z-10 grid size-8 place-items-center rounded-full border-2 bg-card", done ? "border-teal text-teal" : "border-border text-muted-foreground")}>
                      {done ? <CheckCircle2 className="size-4" /> : <step.icon className="size-4" />}
                    </span>
                    <span className={cn("mt-2 text-[11px] font-semibold sm:text-xs", done ? "text-navy" : "text-muted-foreground")}>{step.label}</span>
                  </div>
                );
              })}
            </div>
          )}
          {order.status === "awaiting_rx" && (
            <p className="mt-4 rounded-lg bg-warning/10 px-3 py-2 text-center text-xs font-semibold text-warning">الطلب بانتظار مراجعة الروشتة من الصيدلية.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle className="text-base">أصناف الطلب</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {(order.items || []).map((item, index) => {
                const medicine = item.medicine || order.itemSnapshots?.[index];
                return (
                  <div key={item.id || item.offerId || index} className="flex items-center gap-3 border-b pb-3 last:border-0 last:pb-0">
                    <MedicineThumb id={item.medicineId} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-navy">{medicine?.nameAr || medicine?.name || "دواء تجريبي"}</p>
                      <p className="text-xs text-muted-foreground">{medicine?.strength} • الكمية {n(item.quantity)}</p>
                    </div>
                    <p className="text-sm font-bold">{egp(item.lineTotal)}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {showRx && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><FileImage className="size-5 text-teal" /> الروشتة</CardTitle></CardHeader>
              <CardContent>
                {order.rxImageUrl ? (
                  <div className="space-y-3">
                    <Image src={order.rxImageUrl} alt="روشتة الطلب" width={640} height={360} unoptimized className="h-auto max-h-72 w-auto rounded-lg border object-contain" />
                    <p className="text-xs text-muted-foreground">صورة تجريبية محفوظة محلياً — لا تمثل سجلاً طبياً حقيقياً.</p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-5 text-center">
                    <p className="text-sm text-muted-foreground">لم تُرفع صورة الروشتة بعد.</p>
                    <Button variant="outline" className="mt-3 gap-2" onClick={() => fileRef.current?.click()} disabled={busy}><Upload className="size-4" /> رفع صورة</Button>
                  </div>
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={uploadPrescription} />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle className="text-base">سجل الحالة</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {[...(order.statusHistory || [])].reverse().map((event, index) => (
                <div key={`${event.status}-${event.at}-${index}`} className="flex gap-3">
                  <Circle className={cn("mt-1 size-3 shrink-0", index === 0 ? "fill-teal text-teal" : "text-border")} />
                  <div>
                    <p className="text-sm font-semibold text-navy">{statusMeta(event.status).label}</p>
                    <p className="text-xs text-muted-foreground">{event.note} • {new Date(event.at).toLocaleString("ar-EG", { dateStyle: "short", timeStyle: "short" })}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardContent className="space-y-3 p-5 text-sm">
              <h2 className="font-bold text-navy">ملخص الدفع</h2>
              <div className="flex justify-between"><span className="text-muted-foreground">المجموع الفرعي</span><span>{egp(order.subtotal)}</span></div>
              {order.discountTotal > 0 && <div className="flex justify-between text-teal"><span>الخصم</span><span>-{egp(order.discountTotal)}</span></div>}
              <div className="flex justify-between"><span className="text-muted-foreground">التوصيل</span><span>{egp(order.deliveryFee)}</span></div>
              <div className="flex justify-between border-t pt-3 font-bold text-navy"><span>الإجمالي</span><span>{egp(order.total)}</span></div>
              <p className="text-xs text-muted-foreground">{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 p-5 text-sm">
              <h2 className="flex items-center gap-2 font-bold text-navy"><MapPin className="size-4 text-teal" /> عنوان التوصيل</h2>
              <p className="font-semibold">{order.address?.label || "عنوان التوصيل"}</p>
              <p className="text-muted-foreground">{order.address?.street} — مبنى {order.address?.building}</p>
              <p className="text-xs text-muted-foreground" dir="ltr">{order.address?.phone}</p>
              {order.notes && <p className="rounded bg-muted/50 p-2 text-xs">ملاحظة: {order.notes}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 p-5 text-sm">
              <h2 className="font-bold text-navy">الصيدلية</h2>
              <p>{order.pharmacy?.name || "صيدلية تجريبية"}</p>
              <p className="text-xs text-muted-foreground">{order.pharmacy?.area}</p>
              <Button variant="outline" size="sm" className="mt-1" asChild><Link href={`/patient/pharmacies/${order.pharmacyId}`}>عرض الصيدلية</Link></Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export function OrderDetailsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-28 w-full" />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]"><Skeleton className="h-80" /><Skeleton className="h-80" /></div>
    </div>
  );
}
