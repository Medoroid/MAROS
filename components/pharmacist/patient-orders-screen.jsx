"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, FilterX, RefreshCw, Search, Users } from "lucide-react";
import { usePatientOrders } from "./patient-orders-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import {
  PATIENT_STATUSES,
  PHARMACY_DECISIONS,
  PRESCRIPTION_REVIEWS,
  QUICK_FILTERS,
  DECISION_LABEL,
  REVIEW_LABEL,
  STATUS_LABEL,
} from "@/lib/pharmacist/patient-orders/utils/patient-order-status";
import { formatCount, formatDate } from "@/lib/pharmacist/utils/pricing";
import {
  PatientDecisionBadge,
  PatientStatusBadge,
  PrescriptionRequirementBadge,
  PrescriptionReviewBadge,
} from "./patient-order-badges";
import {
  PhButton,
  PhEmpty,
  PhField,
  PhInput,
  PhMoney,
  PhNotice,
  PhPageHead,
  PhPanel,
  PhRowsSkeleton,
  PhSelect,
  PhSkeleton,
  PhTable,
} from "./ui";

const PAGE_SIZE = 8;

const EMPTY_FILTERS = {
  q: "",
  status: "",
  decision: "",
  rx: "",
  review: "",
  dateFrom: "",
  dateTo: "",
  sort: "date_desc",
};

const SORT_OPTIONS = [
  ["date_desc", "الأحدث أولًا"],
  ["date_asc", "الأقدم أولًا"],
  ["total_desc", "الإجمالي: الأعلى أولًا"],
  ["total_asc", "الإجمالي: الأقل أولًا"],
];

export function PatientOrdersScreen() {
  const { service, summary, ready, unread, refreshAll } = usePatientOrders();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [quick, setQuick] = useState("all");
  const [visible, setVisible] = useState(PAGE_SIZE);

  const query = { ...filters, quick: quick === "all" ? "" : quick };
  const { data, loading, error, reload } = useAsyncData(
    () => service.getPatientOrders(query),
    JSON.stringify(query),
  );

  const setFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setVisible(PAGE_SIZE);
  };

  const clearAll = () => {
    setFilters(EMPTY_FILTERS);
    setQuick("all");
    setVisible(PAGE_SIZE);
  };

  const rows = data ?? [];
  const shown = rows.slice(0, visible);

  const metrics = [
    ["total", "إجمالي طلبات المرضى", summary?.total],
    ["newOrders", "جديدة بانتظار المراجعة", summary?.newOrders],
    ["awaitingRx", "بانتظار مراجعة الروشتة", summary?.awaitingRx],
    ["accepted", "مقبولة من الصيدلية", summary?.accepted],
    ["preparing", "قيد التجهيز", summary?.preparing],
    ["out", "خرجت للتوصيل", summary?.out],
    ["delivered", "تم التسليم", summary?.delivered],
    ["rejected", "مرفوضة", summary?.rejected],
  ];

  const quickCounts = {
    all: summary?.total,
    new: summary?.newOrders,
    awaiting_rx: summary?.awaitingRx,
    accepted: summary?.accepted,
    preparing: summary?.preparing,
    out: summary?.out,
    completed: summary?.delivered,
    rejected: summary?.rejected,
  };

  async function refresh() {
    await refreshAll();
    reload();
  }

  return (
    <>
      <PhPageHead
        title="طلبات المرضى الواردة"
        subtitle="مسار المريض → الصيدلية: مراجعة الطلبات وقبولها وتجهيزها في وضع تجريبي ببيانات وهمية."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "طلبات المرضى" }]}
        action={
          <div className="flex items-center gap-2">
            <PhButton as="link" href="/pharmacist/dashboard" size="sm" variant="outline">
              لوحة التحكم
            </PhButton>
            <PhButton size="sm" variant="outline" onClick={refresh}>
              <RefreshCw className="size-3.5" /> تحديث
            </PhButton>
          </div>
        }
      />

      <PhNotice tone="warning" className="mb-4">
        واجهة تجريبية: كل الطلبات والأسماء والأسعار والروشتات بيانات وهمية محفوظة في متصفحك فقط. لا يتم إرسال أي شيء إلى مريض أو صيدلية حقيقية.
      </PhNotice>

      {unread > 0 && (
        <PhNotice tone="blue" className="mb-4">
          <Bell className="mt-0.5 size-3.5 shrink-0" />
          <span>
            لديك {formatCount(unread)} إشعارًا من طلبات المرضى.{" "}
            <Link href="/pharmacist/notifications" className="font-bold underline">
              عرض الإشعارات
            </Link>
          </span>
        </PhNotice>
      )}

      <section aria-label="ملخص طلبات المرضى" className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8">
        {metrics.map(([key, label, value]) => (
          <div key={key} className="border bg-card px-3 py-2.5">
            <p className="text-[10px] leading-4 text-muted-foreground">{label}</p>
            {ready || summary ? (
              <p className="tabular mt-1 text-xl font-bold text-navy" data-metric={key} data-value={value ?? 0}>
                {formatCount(value ?? 0)}
              </p>
            ) : (
              <PhSkeleton className="mt-1 h-6 w-10" />
            )}
          </div>
        ))}
      </section>

      <section aria-label="مرشحات سريعة" className="mt-4">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="مرشحات سريعة للطلبات">
          {QUICK_FILTERS.map((item) => {
            const active = quick === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setQuick(item.key);
                  setVisible(PAGE_SIZE);
                }}
                className={
                  "inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors " +
                  (active ? "border-brand-blue bg-soft-blue text-navy" : "bg-card text-muted-foreground hover:bg-muted")
                }
              >
                {item.label}
                <span className="tabular rounded bg-card px-1 text-[10px] text-muted-foreground">
                  {formatCount(quickCounts[item.key] ?? 0)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-4">
        <PhPanel
          title="البحث والتصفية"
          subtitle="ابحث برقم الطلب أو اسم المريض، وصفِّ حسب الحالة والروشتة والتاريخ."
          action={
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold text-navy hover:bg-muted"
            >
              <FilterX className="size-3" /> مسح كل المرشحات
            </button>
          }
        >
          <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
            <PhField label="بحث برقم الطلب أو اسم المريض" className="md:col-span-2">
              <PhInput
                type="search"
                value={filters.q}
                onChange={(event) => setFilter("q", event.target.value)}
                placeholder="MR-5001 أو اسم المريض"
                aria-label="بحث برقم الطلب أو اسم المريض"
              />
            </PhField>
            <PhField label="قرار الصيدلية">
              <PhSelect value={filters.decision} onChange={(event) => setFilter("decision", event.target.value)}>
                <option value="">كل القرارات</option>
                {PHARMACY_DECISIONS.map((value) => (
                  <option key={value} value={value}>{DECISION_LABEL[value]}</option>
                ))}
              </PhSelect>
            </PhField>
            <PhField label="حالة التنفيذ">
              <PhSelect value={filters.status} onChange={(event) => setFilter("status", event.target.value)}>
                <option value="">كل الحالات</option>
                {PATIENT_STATUSES.map((value) => (
                  <option key={value} value={value}>{STATUS_LABEL[value]}</option>
                ))}
              </PhSelect>
            </PhField>
            <PhField label="الروشتة">
              <PhSelect value={filters.rx} onChange={(event) => setFilter("rx", event.target.value)}>
                <option value="">الكل</option>
                <option value="true">تحتاج روشتة</option>
                <option value="false">لا تحتاج روشتة</option>
              </PhSelect>
            </PhField>
            <PhField label="مراجعة الروشتة">
              <PhSelect value={filters.review} onChange={(event) => setFilter("review", event.target.value)}>
                <option value="">كل حالات المراجعة</option>
                {PRESCRIPTION_REVIEWS.map((value) => (
                  <option key={value} value={value}>{REVIEW_LABEL[value]}</option>
                ))}
              </PhSelect>
            </PhField>
            <PhField label="من تاريخ">
              <PhInput
                type="date"
                value={filters.dateFrom}
                max={filters.dateTo || undefined}
                onChange={(event) => setFilter("dateFrom", event.target.value)}
              />
            </PhField>
            <PhField label="إلى تاريخ">
              <PhInput
                type="date"
                value={filters.dateTo}
                min={filters.dateFrom || undefined}
                onChange={(event) => setFilter("dateTo", event.target.value)}
              />
            </PhField>
            <PhField label="ترتيب النتائج">
              <PhSelect value={filters.sort} onChange={(event) => setFilter("sort", event.target.value)}>
                {SORT_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </PhSelect>
            </PhField>
          </div>
        </PhPanel>
      </div>

      <div className="mt-4">
        <PhPanel
          title={"الطلبات (" + formatCount(rows.length) + ")"}
          subtitle="الطلبات الجديدة مميزة بخلفية فاتحة ووسم «جديد» — البيانات وهمية."
        >
          {loading ? (
            <PhRowsSkeleton rows={6} />
          ) : error ? (
            <PhEmpty
              title="تعذّر تحميل طلبات المرضى"
              body={error}
              action={<PhButton onClick={reload}>إعادة المحاولة</PhButton>}
            />
          ) : rows.length === 0 ? (
            <PhEmpty
              title="لا توجد طلبات مطابقة"
              body="جرّب تغيير المرشحات أو امسحها لعرض كل الطلبات التجريبية."
              action={
                <PhButton variant="outline" onClick={clearAll}>
                  <Search className="size-3.5" /> مسح المرشحات
                </PhButton>
              }
            />
          ) : (
            <>
              <PhTable
                headers={[
                  "رقم الطلب",
                  "المريض",
                  "تاريخ الإنشاء",
                  "الأصناف",
                  "الإجمالي",
                  "الروشتة",
                  "القرار",
                  "حالة التنفيذ",
                  "إجراءات",
                ]}
              >
                {shown.map((order) => {
                  const isNew = order.pharmacyDecision === "pending";
                  const href = "/pharmacist/patient-orders/" + order.id;
                  return (
                    <tr
                      key={order.id}
                      data-order-id={order.id}
                      data-testid="patient-order-row"
                      className={isNew ? "border-s-2 border-warning bg-soft-warning/20" : "hover:bg-muted/40"}
                    >
                      <td className="px-3 py-3">
                        <Link href={href} className="tabular font-bold text-navy hover:underline">
                          {order.orderNumber}
                        </Link>
                        {isNew && (
                          <span className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-warning">
                            <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" /> جديد
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <span className="block text-xs font-semibold text-navy">{order.patient?.name ?? "—"}</span>
                        <span dir="ltr" className="block text-[10px] text-muted-foreground">{order.patient?.phone ?? ""}</span>
                      </td>
                      <td className="px-3 py-3 text-[11px] text-muted-foreground">{formatDate(order.createdAt)}</td>
                      <td className="tabular px-3 py-3">{formatCount(order.items.length)}</td>
                      <td className="px-3 py-3"><PhMoney value={order.total} strong /></td>
                      <td className="px-3 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <PrescriptionRequirementBadge required={order.requiresPrescription} />
                          {order.requiresPrescription && (
                            <PrescriptionReviewBadge review={order.prescriptionReview} short />
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <PatientDecisionBadge decision={order.pharmacyDecision} short />
                      </td>
                      <td className="px-3 py-3"><PatientStatusBadge status={order.status} /></td>
                      <td className="px-3 py-3">
                        <Link
                          href={href}
                          className="whitespace-nowrap text-xs font-bold text-brand-blue hover:underline"
                        >
                          {isNew ? "مراجعة الطلب" : "التفاصيل"}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </PhTable>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
                <p className="text-[11px] text-muted-foreground">
                  عرض {formatCount(shown.length)} من {formatCount(rows.length)} طلبًا.
                </p>
                {visible < rows.length && (
                  <PhButton variant="outline" size="sm" onClick={() => setVisible((value) => value + PAGE_SIZE)}>
                    عرض المزيد ({formatCount(rows.length - visible)} متبقٍ)
                  </PhButton>
                )}
              </div>
            </>
          )}
        </PhPanel>
      </div>

      <p className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
        <Users className="size-3.5" /> طلبات المرضى منفصلة تمامًا عن طلبات توريد المخازن. لا يوجد اتصال بأي واجهة مريض حقيقية.
      </p>

    </>
  );
}
