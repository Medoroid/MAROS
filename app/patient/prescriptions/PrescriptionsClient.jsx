"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileImage, Upload } from "lucide-react";
import { Button } from "@/components/ui";
import { Card, CardContent } from "@/components/ui";
import { Badge, EmptyState, ErrorState, LoadingState } from "@/components/ui";
import { n, patientService } from "@/lib/services/patient";
import { statusMeta } from "@/lib/patient-orders/status";

export default function PrescriptionsClient() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const loadPrescriptions = () => {
    let active = true;
    patientService
      .getOrders({ limit: 100 })
      .then((result) => active && setOrders(result.data.filter((order) => order.requiresPrescription || order.rxUploaded)))
      .catch((error) => active && setLoadError(error.message || "تعذر تحميل الوصفات"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  };

  useEffect(() => loadPrescriptions(), []);

  if (loading) return <LoadingState message="جاري تحميل الوصفات الطبية..." />;
  if (loadError) return <ErrorState message={loadError} onRetry={() => { setLoading(true); setLoadError(""); loadPrescriptions(); }} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">الوصفات الطبية</h1>
        <p className="mt-1 text-sm text-muted-foreground">الوصفات المرتبطة بطلباتك وحالة مراجعتها من الصيدلية.</p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          illustration="medicines"
          title="لا توجد وصفات مرتبطة بطلباتك"
          description="عند طلب دواء يستلزم روشتة، ستظهر هنا لإضافة صورة توضيحية أو متابعة حالة المراجعة."
          action={{ label: "ابحث عن دواء", onClick: () => router.push("/patient/medicines"), variant: "primary" }}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => {
            const meta = statusMeta(order.status);
            return (
              <Card key={order.id}>
                <CardContent className="space-y-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 place-items-center rounded-xl bg-teal/10 text-teal"><FileImage className="size-5" /></span>
                      <div>
                        <p className="font-bold text-navy" dir="ltr">{order.orderNumber}</p>
                        <p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleDateString("ar-EG", { dateStyle: "medium" })}</p>
                      </div>
                    </div>
                    <Badge variant={meta.variant} size="sm">{meta.label}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <Badge variant={order.rxUploaded ? "success" : "warning"}>{order.rxUploaded ? "صورة مرفقة" : "بانتظار الصورة"}</Badge>
                    <Badge variant="outline">{n(order.items?.length || 0)} صنف</Badge>
                    <Badge variant="outline">{order.requiresPrescription ? "يتطلب روشتة" : "روشتة مرفقة"}</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" asChild><Link href={`/patient/orders/${order.id}`}><ArrowLeft className="size-4 me-1" /> التفاصيل</Link></Button>
                    {!order.rxUploaded && <Button size="sm" variant="outline" asChild><Link href={`/patient/orders/${order.id}`}><Upload className="size-4 me-1" /> رفع الصورة</Link></Button>}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
