"use client";

import Link from "next/link";
import { ArrowLeft, Bell, ClipboardList, PackageSearch, Search, ShoppingCart, Scale, Users } from "lucide-react";
import { usePharmacist } from "./pharmacist-provider";
import { usePatientOrders } from "./patient-orders-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { PhBadge, PhButton, PhEmpty, PhMoney, PhNotice, PhPageHead, PhPanel, PhRowsSkeleton, PhSkeleton, PhStatusBadge } from "./ui";
import { formatDate } from "@/lib/pharmacist/utils/pricing";

const metricLabels = [
  ["totalOrders", "إجمالي طلبات التوريد"],
  ["pendingOrders", "طلبات قيد الانتظار"],
  ["acceptedOrders", "طلبات مقبولة"],
  ["rejectedOrders", "طلبات مرفوضة"],
  ["warehouseMedicines", "أدوية متاحة في المخازن"],
  ["warehouses", "مخازن في البيانات التجريبية"],
];

const quickActions = [
  { to: "/pharmacist/medicines", label: "ابحث عن دواء", icon: Search },
  { to: "/pharmacist/compare", label: "قارن أسعار المخازن", icon: Scale },
  { to: "/pharmacist/purchase-cart", label: "أنشئ طلب توريد", icon: ShoppingCart },
  { to: "/pharmacist/orders", label: "اعرض طلبات التوريد", icon: ClipboardList },
];

export function DashboardScreen() {
  const { service, session } = usePharmacist();
  const { data, loading, error, reload } = useAsyncData(() => service.getDashboard(), "dashboard");
  const patientOrders = usePatientOrders();

  return (
    <>
      <PhPageHead
        title="لوحة تحكم الصيدلي"
        subtitle={`مرحبًا، ${session?.name ?? "حساب تجريبي"} — نظرة سريعة على نشاط التوريد (بيانات وهمية).`}
        breadcrumbs={[{ label: "بوابة الصيدلي" }, { label: "لوحة التحكم" }]}
        action={
          <PhButton as="link" href="/pharmacist/medicines" size="sm">
            <Search className="size-3.5" /> بحث جديد
          </PhButton>
        }
      />

      <PhNotice tone="warning" className="mb-5">
        وضع تجريبي: كل الأرقام والعروض والطلبات محاكاة محلية. لا يوجد اتصال بأي مخزن أو خدمة خارجية.
      </PhNotice>

      {loading ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {metricLabels.map(([key]) => (
              <PhSkeleton key={key} className="h-20" />
            ))}
          </div>
          <PhPanel title="طلبات حديثة"><PhRowsSkeleton rows={3} /></PhPanel>
        </div>
      ) : error ? (
        <PhEmpty title="تعذّر تحميل لوحة التحكم" body={error} action={<PhButton onClick={reload}>إعادة المحاولة</PhButton>} />
      ) : (
        <div className="space-y-5">
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {metricLabels.map(([key, label]) => (
              <div key={key} className="border bg-card px-4 py-3">
                <p className="text-[11px] leading-5 text-muted-foreground">{label}</p>
                <p className="tabular mt-1 text-2xl font-bold text-navy">{data?.metrics?.[key] ?? 0}</p>
              </div>
            ))}
          </section>

          {/* Workflow A — patient → pharmacy. Kept visually separate from supply. */}
          <PhPanel
            title="طلبات المرضى الواردة — مسار منفصل"
            subtitle="بيانات تجريبية للصيدلية المستلِمة؛ لا تُخلط مع طلبات توريد المخازن"
            action={
              <Link href="/pharmacist/patient-orders" className="flex items-center gap-1 text-xs font-bold text-brand-blue">
                فتح طلبات المرضى <ArrowLeft className="size-3" />
              </Link>
            }
          >
            <div className="grid grid-cols-2 gap-2 border-b p-3 lg:grid-cols-4">
              {[
                ["إجمالي طلبات المرضى", patientOrders.summary?.total],
                ["جديدة بانتظار القرار", patientOrders.summary?.newOrders],
                ["بانتظار الروشتة", patientOrders.summary?.awaitingRx],
                ["مرفوضة", patientOrders.summary?.rejected],
              ].map(([label, value]) => (
                <div key={label} className="border px-3 py-2">
                  <p className="text-[10px] text-muted-foreground">{label}</p>
                  <p className="tabular text-lg font-bold text-navy">{value ?? 0}</p>
                </div>
              ))}
            </div>
            {!patientOrders.ready ? (
              <PhRowsSkeleton rows={2} />
            ) : patientOrders.summary?.latest?.length ? (
              <ul className="divide-y">
                {patientOrders.summary.latest.slice(0, 3).map((o) => (
                  <li key={o.id}>
                    <Link href={`/pharmacist/patient-orders/${o.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/50">
                      <Users className="size-4 shrink-0 text-brand-blue" />
                      <span className="min-w-0 flex-1">
                        <span className="tabular block text-xs font-bold text-navy">{o.orderNumber}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">{o.patient?.name}</span>
                      </span>
                      <PhBadge tone={o.pharmacyDecision === "pending" ? "warning" : o.pharmacyDecision === "accepted" ? "teal" : "error"}>
                        {o.pharmacyDecision === "pending" ? "جديد" : o.pharmacyDecision === "accepted" ? "مقبول" : "مرفوض"}
                      </PhBadge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-4 py-4 text-xs text-muted-foreground">لا توجد طلبات مرضى في العينة.</p>
            )}
            {patientOrders.unread > 0 && (
              <p className="border-t px-4 py-2 text-[11px] text-brand-blue">
                {patientOrders.unread} إشعارًا جديدًا من طلبات المرضى — راجعها من شريط التنقل.
              </p>
            )}
          </PhPanel>

          <section className="grid gap-5 [&>*]:min-w-0 lg:grid-cols-2">
            <PhPanel
              title="طلبات التوريد الأخيرة"
              subtitle="آخر أربعة طلبات منسوخة من السجل المحلي"
              action={<Link href="/pharmacist/orders" className="flex items-center gap-1 text-xs font-bold text-brand-blue">كل الطلبات <ArrowLeft className="size-3" /></Link>}
            >
              {data?.recentOrders?.length ? (
                <ul className="divide-y">
                  {data.recentOrders.map((o) => (
                    <li key={o.id}>
                      <Link href={`/pharmacist/orders/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
                        <span className="min-w-0 flex-1">
                          <span className="tabular block text-xs font-bold text-navy">{o.orderNumber}</span>
                          <span className="block truncate text-[11px] text-muted-foreground">{o.warehouse?.nameAr ?? "مخزن غير معروف"}</span>
                        </span>
                        <PhStatusBadge status={o.status} />
                        <span className="tabular hidden text-xs font-semibold sm:block"><PhMoney value={o.total} /></span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <PhEmpty className="border-0" title="لا توجد طلبات بعد" body="أنشئ أول طلب توريد من سلة التوريد." />
              )}
            </PhPanel>

            <PhPanel title="إجراءات سريعة" subtitle="اختصارات لمسار التوريد">
              <div className="grid grid-cols-2 gap-2 p-4">
                {quickActions.map((a) => (
                  <Link key={a.to} href={a.to} className="flex items-center gap-2 rounded border px-3 py-3 text-xs font-semibold text-navy hover:bg-soft-blue">
                    <a.icon className="size-4 text-brand-blue" /> {a.label}
                  </Link>
                ))}
              </div>
            </PhPanel>
          </section>

          <section className="grid gap-5 [&>*]:min-w-0 lg:grid-cols-2">
            <PhPanel title="عروض موصى بها" subtitle="أقل سعر بين العروض المتاحة والخصومة">
              {data?.recommendedOffers?.length ? (
                <ul className="divide-y">
                  {data.recommendedOffers.map((o) => (
                    <li key={o.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="min-w-0 flex-1">
                        <Link href={`/pharmacist/medicines/${o.medicineId}`} className="block truncate text-xs font-bold text-navy hover:underline">
                          {o.medicine?.nameAr}
                        </Link>
                        <span className="block truncate text-[11px] text-muted-foreground">{o.warehouse?.nameAr}</span>
                      </span>
                      {o.discountPercentage ? <PhBadge tone="teal">خصم {o.discountPercentage}%</PhBadge> : null}
                      <PhMoney value={o.effectivePrice} strong />
                    </li>
                  ))}
                </ul>
              ) : (
                <PhEmpty className="border-0" title="لا توجد عروض موصى بها" body="ستظهر العروض عند توفر بيانات تجريبية." />
              )}
            </PhPanel>

            <div className="space-y-5">
              <PhPanel title="طلبات بانتظار رد المخزن" subtitle="محاكاة فقط — لم يُرسل أي طلب فعلي">
                {data?.awaitingOrders?.length ? (
                  <ul className="divide-y">
                    {data.awaitingOrders.map((o) => (
                      <li key={o.id} className="flex items-center gap-3 px-4 py-2.5 text-xs">
                        <span className="tabular font-bold text-navy">{o.orderNumber}</span>
                        <span className="flex-1 truncate text-muted-foreground">{o.warehouse?.nameAr}</span>
                        <PhStatusBadge status={o.status} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <PhEmpty className="border-0" title="لا شيء قيد الانتظار" body="كل الطلبات بحالة نهائية في البيانات التجريبية." />
                )}
              </PhPanel>

              <PhPanel title="آخر عمليات البحث" subtitle="محفوظة محليًا في المتصفح">
                {data?.recentSearches?.length ? (
                  <div className="flex flex-wrap gap-2 p-4">
                    {data.recentSearches.map((q) => (
                      <Link key={q} href={`/pharmacist/medicines?q=${encodeURIComponent(q)}`} className="rounded border px-2 py-1 text-[11px] font-semibold text-navy hover:bg-muted">
                        {q}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="px-4 py-5 text-xs text-muted-foreground">لم تجرِ أي عملية بحث بعد.</p>
                )}
              </PhPanel>
            </div>
          </section>

          <PhPanel
            title="آخر الإشعارات"
            action={<Link href="/pharmacist/notifications" className="flex items-center gap-1 text-xs font-bold text-brand-blue"><Bell className="size-3" /> كل الإشعارات</Link>}
          >
            {data?.notifications?.length ? (
              <ul className="divide-y">
                {data.notifications.map((note) => (
                  <li key={note.id} className="flex items-start gap-3 px-4 py-3">
                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${note.read ? "bg-muted" : "bg-teal"}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-bold text-navy">{note.title}</span>
                      <span className="block text-[11px] leading-5 text-muted-foreground">{note.body}</span>
                    </span>
                    <span className="hidden whitespace-nowrap text-[11px] text-muted-foreground sm:block">{formatDate(note.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <PhEmpty className="border-0" title="لا توجد إشعارات" body="ستظهر تحديثات الطلبات هنا محليًا." />
            )}
          </PhPanel>

          <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <PackageSearch className="size-3.5" /> البيانات كلها تجريبية؛ لا يتم إرسال طلبات إلى مخازن حقيقية.
          </p>
        </div>
      )}
    </>
  );
}
