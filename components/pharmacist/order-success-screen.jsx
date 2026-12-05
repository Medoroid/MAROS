"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { usePharmacist } from "./pharmacist-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { PhButton, PhEmpty, PhMoney, PhNotice, PhPageHead, PhPanel, PhRowsSkeleton, PhStatusBadge } from "./ui";
import { formatCount, formatDate } from "@/lib/pharmacist/utils/pricing";

export function OrderSuccessScreen() {
  const { id } = useParams();
  const { service } = usePharmacist();
  const { data, loading, error, reload } = useAsyncData(() => service.getOrderById(id), `success-${id}`);

  return (
    <>
      <PhPageHead title="تم إنشاء طلب التوريد" breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "طلبات التوريد", href: "/pharmacist/orders" }, { label: "تم الإنشاء" }]} />
      {loading ? (
        <PhPanel><PhRowsSkeleton rows={3} /></PhPanel>
      ) : error || !data ? (
        <PhEmpty title="تعذّر عرض الطلب" body={error ?? "الطلب غير موجود في السجل المحلي."} action={<PhButton onClick={reload}>إعادة المحاولة</PhButton>} />
      ) : (
        <div className="mx-auto max-w-2xl">
          <PhPanel>
            <div className="px-6 py-8 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded bg-soft-teal text-accent-foreground">
                <CheckCircle2 className="size-7" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-navy">تم إنشاء الطلب محليًا</h2>
              <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-muted-foreground">
                حُفظ الطلب في متصفحك برقم تعريفي فريد. لم يُرسل إلى أي مخزن حقيقي.
              </p>
              <p dir="ltr" className="tabular mt-4 font-brand text-xl font-bold text-navy">{data.orderNumber}</p>
            </div>
            <dl className="mx-6 divide-y border-t text-xs">
              <div className="flex justify-between py-3"><dt className="text-muted-foreground">المخزن</dt><dd className="font-semibold text-navy">{data.warehouse?.nameAr}</dd></div>
              <div className="flex justify-between py-3"><dt className="text-muted-foreground">عدد الأصناف</dt><dd className="tabular font-semibold">{formatCount(data.items.length)}</dd></div>
              <div className="flex justify-between py-3"><dt className="text-muted-foreground">الإجمالي</dt><dd className="font-semibold text-navy"><PhMoney value={data.total} strong /></dd></div>
              <div className="flex justify-between py-3"><dt className="text-muted-foreground">تاريخ الإنشاء</dt><dd>{formatDate(data.createdAt)}</dd></div>
              <div className="flex justify-between py-3"><dt className="text-muted-foreground">الحالة</dt><dd><PhStatusBadge status={data.status} /></dd></div>
            </dl>
            <div className="flex flex-wrap justify-center gap-2 p-6">
              <PhButton as="link" href={`/pharmacist/orders/${data.id}`}>عرض تفاصيل الطلب</PhButton>
              <PhButton as="link" href="/pharmacist/orders" variant="outline">كل الطلبات</PhButton>
              <PhButton as="link" href="/pharmacist/medicines" variant="ghost">طلب جديد</PhButton>
            </div>
          </PhPanel>
          <PhNotice tone="warning" className="mt-4">
            وضع تجريبي — بيانات وهمية. لا يوجد تأكيد من المخزن ولا أي عملية دفع.
          </PhNotice>
          <p className="mt-4 text-center text-[11px]">
            <Link href="/pharmacist/dashboard" className="text-brand-blue hover:underline">العودة إلى لوحة التحكم</Link>
          </p>
        </div>
      )}
    </>
  );
}
