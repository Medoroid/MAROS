"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, FileText, MapPin, Phone, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { usePatientOrders } from "./patient-orders-provider";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import {
  STATUS_LABEL,
  STATUS_MEANING,
  allowedNextStatuses,
  blockedReason,
  canAccept,
  canReject,
  canReviewPrescription,
} from "@/lib/pharmacist/patient-orders/utils/patient-order-status";
import { formatCount, formatDate } from "@/lib/pharmacist/utils/pricing";
import {
  PatientDecisionBadge,
  PatientStatusBadge,
  PrescriptionRequirementBadge,
  PrescriptionReviewBadge,
} from "./patient-order-badges";
import { PhDialog } from "./ph-dialog";
import {
  PhBadge,
  PhButton,
  PhEmpty,
  PhField,
  PhMoney,
  PhNotice,
  PhPageHead,
  PhPanel,
  PhRowsSkeleton,
  PhTable,
  PhTextarea,
} from "./ui";

const backBreadcrumb = { label: "طلبات المرضى", href: "/pharmacist/patient-orders" };

function eventTitle(event) {
  if (event.kind === "upload") return "رفع الروشتة";
  if (event.kind === "prescription" || event.fromReview) return "مراجعة الروشتة";
  if (!event.fromStatus) return "إنشاء الطلب";
  if (event.fromStatus !== event.toStatus) return "تحديث حالة التنفيذ";
  const note = event.note ?? "";
  if (note.includes("قبول")) return "قرار الصيدلية: قبول";
  if (note.includes("رفض الطلب")) return "قرار الصيدلية: رفض";
  if (note.includes("الروشتة")) return "مراجعة الروشتة";
  return "ملاحظة إجرائية";
}

export function PatientOrderDetailsScreen() {
  const { id } = useParams();
  const patientOrders = usePatientOrders();
  const { service, refreshAll } = patientOrders;
  const { data, loading, error, reload } = useAsyncData(
    () => service.getPatientOrderById(id),
    "patient-order-" + id,
  );
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [busy, setBusy] = useState(false);

  const closeDialog = () => {
    if (busy) return;
    setDialog(null);
    setReason("");
    setReasonError("");
  };

  const openDialog = (next) => {
    setReason("");
    setReasonError("");
    setDialog(next);
  };

  async function run(action, message) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      await refreshAll();
      reload();
      setDialog(null);
      setReason("");
      setReasonError("");
      toast.success(message);
    } catch (actionError) {
      toast.error(actionError?.message ?? "تعذّر تنفيذ الإجراء.");
    } finally {
      setBusy(false);
    }
  }

  function confirmDialog() {
    if (!dialog || busy || !data) return;
    if (dialog.type === "accept") {
      return run(() => service.acceptPatientOrder(data.id), "تم قبول الطلب تجريبيًا.");
    }
    if (dialog.type === "status" && dialog.status) {
      return run(
        () => service.updatePatientOrderStatus(data.id, dialog.status),
        "تم تحديث حالة الطلب تجريبيًا إلى «" + (STATUS_LABEL[dialog.status] ?? dialog.status) + "».",
      );
    }
    if (dialog.type === "reject" || dialog.type === "rx_reject") {
      if (!reason.trim()) {
        setReasonError("السبب مطلوب لإتمام الرفض.");
        return;
      }
      if (dialog.type === "reject") {
        return run(() => service.rejectPatientOrder(data.id, reason), "تم رفض الطلب تجريبيًا.");
      }
      return run(
        () => service.reviewPrescription(data.id, "rejected", reason),
        "تم رفض الروشتة تجريبيًا.",
      );
    }
    if (dialog.type === "rx_approve") {
      return run(
        () => service.reviewPrescription(data.id, "approved"),
        "تم اعتماد الروشتة تجريبيًا (بدون مراجعة طبية حقيقية).",
      );
    }
    return undefined;
  }

  if (loading) {
    return (
      <>
        <PhPageHead
          title="تفاصيل طلب المريض"
          breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, backBreadcrumb, { label: "التفاصيل" }]}
        />
        <PhPanel><PhRowsSkeleton rows={6} /></PhPanel>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <PhPageHead
          title="تفاصيل طلب المريض"
          breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, backBreadcrumb, { label: "غير موجود" }]}
        />
        <PhEmpty
          title="الطلب غير موجود"
          body={error ?? "رقم الطلب غير مسجل في البيانات التجريبية، أو أن المعرّف غير صحيح."}
          action={
            <PhButton as="link" href="/pharmacist/patient-orders">
              العودة إلى طلبات المرضى
            </PhButton>
          }
        />
      </>
    );
  }

  const transitions = allowedNextStatuses(data);
  const blocked = blockedReason(data);
  const address = data.address ?? {};
  const buildingLine = [
    address.building ? "مبنى " + address.building : "",
    address.floor ? "دور " + address.floor : "",
    address.apt ? "شقة " + address.apt : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const events = [...(data.events ?? [])].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const attachment = data.attachment;

  return (
    <>
      <PhPageHead
        title={"طلب المريض " + data.orderNumber}
        subtitle={"أُنشئ في " + formatDate(data.createdAt) + " — آخر تحديث " + formatDate(data.updatedAt)}
        breadcrumbs={[
          { label: "بوابة الصيدلي", href: "/pharmacist/dashboard" },
          backBreadcrumb,
          { label: data.orderNumber },
        ]}
        action={
          <Link href="/pharmacist/patient-orders" className="flex items-center gap-1 text-xs font-bold text-brand-blue">
            <ArrowLeft className="size-3" /> رجوع للطلبات
          </Link>
        }
      />

      <PhNotice tone="warning" className="mb-4">
        صفحة تجريبية: بيانات المريض والأسعار والروشتة وهمية بالكامل. تنعكس تغييرات الحالة على طلب المريض داخل هذا المتصفح فقط، ولا تصل إلى خادم حقيقي.
      </PhNotice>

      <PhPanel title="ملخص الطلب" subtitle="حالة التنفيذ الحالية منفصلة عن قرار الصيدلية ومراجعة الروشتة.">
        <dl className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-5">
          <div>
            <dt className="text-[10px] text-muted-foreground">قرار الصيدلية</dt>
            <dd className="mt-1"><PatientDecisionBadge decision={data.pharmacyDecision} /></dd>
          </div>
          <div>
            <dt className="text-[10px] text-muted-foreground">حالة التنفيذ</dt>
            <dd className="mt-1"><PatientStatusBadge status={data.status} /></dd>
          </div>
          <div>
            <dt className="text-[10px] text-muted-foreground">الروشتة</dt>
            <dd className="mt-1 flex flex-wrap gap-1">
              <PrescriptionRequirementBadge required={data.requiresPrescription} />
              {data.requiresPrescription && <PrescriptionReviewBadge review={data.prescriptionReview} short />}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] text-muted-foreground">عدد الأصناف</dt>
            <dd className="tabular mt-1 text-sm font-bold text-navy">{formatCount(data.items.length)}</dd>
          </div>
          <div>
            <dt className="text-[10px] text-muted-foreground">إجمالي الطلب</dt>
            <dd className="mt-1"><PhMoney value={data.total} strong /></dd>
          </div>
        </dl>
      </PhPanel>

      <div className="mt-5 grid gap-5 [&>*]:min-w-0 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <PhPanel
            title="بيانات المريض والتوصيل"
            subtitle="لا تظهر هذه البيانات في أي مسار عام؛ كلها وهمية في هذه النسخة."
            action={<PhBadge tone="warning">بيانات وهمية</PhBadge>}
          >
            <dl className="grid gap-4 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-[10px] text-muted-foreground">اسم المريض</dt>
                <dd className="mt-1 text-sm font-bold text-navy">{data.patient?.name ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-muted-foreground">رقم التواصل</dt>
                <dd className="mt-1 flex items-center gap-1.5 text-sm text-navy">
                  <Phone className="size-3.5 text-muted-foreground" />
                  <span dir="ltr" className="tabular">{data.patient?.phone ?? "—"}</span>
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[10px] text-muted-foreground">عنوان التوصيل</dt>
                <dd className="mt-1 flex items-start gap-1.5 text-xs leading-6 text-navy">
                  <MapPin className="mt-1 size-3.5 shrink-0 text-muted-foreground" />
                  <span>
                    <span className="font-semibold">{address.label ?? "العنوان"}</span>
                    {address.street ? " — " + address.street : ""}
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">
                      {buildingLine || "لم تُسجَّل تفاصيل المبنى أو الدور (حقول اختيارية)."}
                    </span>
                  </span>
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[10px] text-muted-foreground">ملاحظات التوصيل</dt>
                <dd className="mt-1 text-xs leading-6 text-muted-foreground">
                  {address.notes || "لا توجد ملاحظات توصيل مسجلة."}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[10px] text-muted-foreground">ملاحظة الطلب</dt>
                <dd className="mt-1 text-xs leading-6 text-muted-foreground">{data.note || "لا توجد ملاحظة."}</dd>
              </div>
            </dl>
          </PhPanel>

          <PhPanel
            title={"أصناف الطلب (" + formatCount(data.items.length) + ")"}
            subtitle="الأسعار لقطات محفوظة وقت إنشاء الطلب — لا يُعاد حسابها من عروض اليوم."
          >
            <PhTable headers={["الدواء", "التركيز", "الشكل", "العبوة", "الكمية", "سعر الوحدة", "إجمالي الصنف", "الروشتة"]}>
              {data.items.map((item) => (
                <tr
                  key={item.offerId}
                  data-testid="order-item"
                  data-offer-id={item.offerId}
                  data-unit-price={item.unitPrice}
                  data-qty={item.qty}
                  data-value={item.lineTotal}
                >
                  <td className="px-3 py-3">
                    <span className="block text-xs font-bold text-navy">{item.medicine?.nameAr ?? item.medicineId}</span>
                    <span dir="ltr" className="block text-[11px] text-muted-foreground">{item.medicine?.name ?? ""}</span>
                  </td>
                  <td className="px-3 py-3">{item.medicine?.strength ?? "—"}</td>
                  <td className="px-3 py-3">{item.medicine?.form ?? "—"}</td>
                  <td className="px-3 py-3 text-[11px]">{item.medicine?.pack ?? "—"}</td>
                  <td className="tabular px-3 py-3">{formatCount(item.qty)}</td>
                  <td className="px-3 py-3"><PhMoney value={item.unitPrice} /></td>
                  <td className="px-3 py-3"><PhMoney value={item.lineTotal} strong /></td>
                  <td className="px-3 py-3">
                    <PrescriptionRequirementBadge required={Boolean(item.medicine?.rx)} />
                  </td>
                </tr>
              ))}
            </PhTable>
            <dl className="divide-y border-t px-4 py-2 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-muted-foreground">المجموع الفرعي</dt>
                <dd className="tabular" data-testid="order-subtotal" data-value={data.subtotal}><PhMoney value={data.subtotal} /></dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-muted-foreground">رسوم التوصيل</dt>
                <dd className="tabular" data-testid="order-fee" data-value={data.fee}><PhMoney value={data.fee} /></dd>
              </div>
              {data.discount > 0 && (
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-muted-foreground">الخصم</dt>
                  <dd className="tabular text-success">− <PhMoney value={data.discount} /></dd>
                </div>
              )}
              <div className="flex items-center justify-between py-3 text-sm font-bold text-navy">
                <dt>الإجمالي</dt>
                <dd className="tabular" data-testid="order-total" data-value={data.total}>
                  <PhMoney value={data.total} strong />
                </dd>
              </div>
            </dl>
          </PhPanel>

          <PhPanel
            title="الروشتة"
            subtitle="موافقة أو رفض تجريبي لمرفق وهمي — لا يوجد تشخيص طبي ولا تحقق آلي."
          >
            {!data.requiresPrescription ? (
              <div className="p-4">
                <PhNotice tone="teal">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
                  <span>كل أصناف هذا الطلب لا تحتاج روشتة، لذلك لا توجد مراجعة روشتة له.</span>
                </PhNotice>
              </div>
            ) : (
              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <PrescriptionRequirementBadge required />
                  <PrescriptionReviewBadge review={data.prescriptionReview} />
                  <PhBadge tone={data.rxUploaded ? "blue" : "warning"}>
                    {data.rxUploaded ? "مرفق تجريبي مرفوع" : "لم تُرفع روشتة"}
                  </PhBadge>
                </div>

                {data.rxUploaded && attachment ? (
                  <div className="flex flex-wrap items-center gap-3 border p-3">
                    <FileText className="size-5 shrink-0 text-brand-blue" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-navy" dir="ltr">{attachment.fileName}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {attachment.mimeType} · {attachment.sizeLabel}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{attachment.label}</p>
                    </div>
                    <PhButton size="sm" variant="outline" onClick={() => openDialog({ type: "preview" })}>
                      معاينة الروشتة
                    </PhButton>
                  </div>
                ) : (
                  <PhNotice tone="warning">
                    <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
                    <span>
                      لم يرفع المريض صورة روشتة. لا يمكن قبول هذا الطلب أو بدء تجهيزه قبل اعتماد روشتة (قاعدة تجريبية معلنة في التقرير).
                    </span>
                  </PhNotice>
                )}

                {data.prescriptionReview === "rejected" && data.prescriptionRejectReason && (
                  <PhNotice tone="error">
                    <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
                    <span>سبب رفض الروشتة: {data.prescriptionRejectReason}</span>
                  </PhNotice>
                )}

                {canReviewPrescription(data) ? (
                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <PhButton size="sm" variant="teal" onClick={() => openDialog({ type: "rx_approve" })}>
                      اعتماد الروشتة (تجريبي)
                    </PhButton>
                    <PhButton size="sm" variant="outline" onClick={() => openDialog({ type: "rx_reject" })}>
                      رفض الروشتة
                    </PhButton>
                  </div>
                ) : (
                  <p className="border-t pt-3 text-[11px] leading-5 text-muted-foreground">
                    {data.pharmacyDecision === "rejected"
                      ? "الطلب مرفوض؛ لا يمكن تعديل مراجعة الروشتة بعد الرفض."
                      : data.prescriptionReview === "pending"
                        ? "لا توجد إجراءات مراجعة متاحة قبل رفع مرفق الروشتة."
                        : "لا توجد إجراءات مراجعة متاحة في حالة الروشتة الحالية."}
                  </p>
                )}

                <PhNotice tone="warning">
                  <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    المرفق المعروض ملف SVG محلي وهمي وليس روشتة حقيقية. أي اعتماد أو رفض هنا محاكاة بصرية فقط ولا يمثل قرارًا طبيًا.
                  </span>
                </PhNotice>
              </div>
            )}
          </PhPanel>

          <PhPanel
            title="سجل الطلب الزمني"
            subtitle="كل حدث ومسؤوله وحالة ما قبل وبعد — الأحدث في الأسفل."
          >
            <ol data-testid="order-timeline" className="px-4 py-4">
              {events.map((event, index) => {
                const changed = Boolean(event.fromStatus) && event.fromStatus !== event.toStatus;
                const reviewChanged = Boolean(event.fromReview) && event.fromReview !== event.toReview;
                const last = index === events.length - 1;
                return (
                  <li key={event.id} data-testid="timeline-event" className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className="tabular grid size-6 shrink-0 place-items-center rounded-full border bg-muted text-[10px] font-bold text-muted-foreground">
                        {formatCount(index + 1)}
                      </span>
                      {!last && <span className="w-px flex-1 bg-border" aria-hidden="true" />}
                    </div>
                    <div className="min-w-0 flex-1 pb-4">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="text-xs font-bold text-navy">{eventTitle(event)}</p>
                        <span className="tabular text-[10px] text-muted-foreground">{formatDate(event.at)}</span>
                        {last && <PhBadge tone="teal">أحدث حدث</PhBadge>}
                      </div>
                      {reviewChanged ? (
                        <p className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
                          <span>مراجعة الروشتة من</span>
                          <PrescriptionReviewBadge review={event.fromReview} short testId="timeline-from" />
                          <span>إلى</span>
                          <PrescriptionReviewBadge review={event.toReview} short testId="timeline-to" />
                        </p>
                      ) : changed ? (
                        <p className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
                          <span>من</span>
                          <PatientStatusBadge status={event.fromStatus} testId="timeline-from" />
                          <span>إلى</span>
                          <PatientStatusBadge status={event.toStatus} testId="timeline-to" />
                        </p>
                      ) : event.toStatus ? (
                        <p className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
                          <span>الحالة عند الحدث</span>
                          <PatientStatusBadge status={event.toStatus} testId="timeline-to" />
                        </p>
                      ) : null}
                      <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{event.note}</p>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">المسؤول: {event.actor}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </PhPanel>

        </div>

        <aside className="space-y-5">
          <PhPanel title="القرار والإجراءات" subtitle="الإجراءات المتاحة تتبع حالة الطلب الحالية فقط.">
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">قرار الصيدلية</span>
                <PatientDecisionBadge decision={data.pharmacyDecision} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground">حالة التنفيذ</span>
                <PatientStatusBadge status={data.status} />
              </div>
              <p className="text-[11px] leading-5 text-muted-foreground">{STATUS_MEANING[data.status]}</p>

              {data.pharmacyDecision === "pending" && (
                <div className="space-y-2 border-t pt-3">
                  {data.requiresPrescription && data.prescriptionReview !== "approved" && (
                    <PhNotice tone="warning">
                      <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
                      <span>اعتماد الروشتة شرط لقبول هذا الطلب (قاعدة تجريبية).</span>
                    </PhNotice>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {canAccept(data) && (
                      <PhButton variant="teal" size="sm" onClick={() => openDialog({ type: "accept" })}>
                        قبول الطلب
                      </PhButton>
                    )}
                    {canReject(data) && (
                      <PhButton variant="outline" size="sm" onClick={() => openDialog({ type: "reject" })}>
                        رفض الطلب
                      </PhButton>
                    )}
                  </div>
                  {!canAccept(data) && !canReject(data) && (
                    <p className="text-[11px] text-muted-foreground">لا توجد إجراءات قرار متاحة لهذا الطلب.</p>
                  )}
                </div>
              )}

              {data.pharmacyDecision === "accepted" && (
                <div className="space-y-2 border-t pt-3">
                  <p className="text-xs font-bold text-navy">المرحلة التالية</p>
                  {transitions.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {transitions.map((next) => (
                        <PhButton
                          key={next}
                          size="sm"
                          variant="teal"
                          onClick={() => openDialog({ type: "status", status: next })}
                        >
                          تحريك إلى: {STATUS_LABEL[next]}
                        </PhButton>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] leading-5 text-muted-foreground">
                      {blocked || "لا توجد حالة تالية متاحة من الحالة الحالية."}
                    </p>
                  )}
                  <PhNotice tone="warning">
                    الانتقالات أحادية الاتجاه ولا يمكن التراجع عنها في هذه النسخة التجريبية.
                  </PhNotice>
                </div>
              )}

              {data.pharmacyDecision === "rejected" && (
                <PhNotice tone="error">
                  <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
                  <span>الطلب مرفوض. السبب: {data.decisionReason || "غير مسجل"}.</span>
                </PhNotice>
              )}

              <p className="border-t pt-3 text-[11px] leading-5 text-muted-foreground">
                لا يوجد إرسال إشعار حقيقي للمريض، ولا تحديث لحالته في تطبيق المريض. كل تغيير يُحفظ في مساحة عرض منفصلة.
              </p>
            </div>
          </PhPanel>

          <PhPanel title="حدود هذه النسخة">
            <ul className="space-y-2 p-4 text-[11px] leading-5 text-muted-foreground">
              <li>• لا تحقق طبي آلي ولا قواعد وصفة حقيقية.</li>
              <li>• لا دفع إلكتروني ولا تكامل مع شركات توصيل.</li>
              <li>• حالة «خرج للتوصيل» تُعرض في الواجهتين، لكن لا يوجد تتبع GPS أو شركة توصيل.</li>
              <li>• المزامنة بين واجهتي المريض والصيدلي محلية داخل المتصفح فقط، وليست تكاملاً عبر خادم.</li>
            </ul>
          </PhPanel>

        </aside>
      </div>


      <PhDialog
        open={dialog?.type === "preview"}
        title="معاينة الروشتة التجريبية"
        description="هذا الملف SVG وهمي محفوظ محليًا، وليس روشتة حقيقية ولا يحتوي بيانات طبية."
        onClose={closeDialog}
        size="lg"
        footer={<PhButton variant="outline" onClick={closeDialog}>إغلاق المعاينة</PhButton>}
      >
        {attachment ? (
          <div className="space-y-3">
            <Image
              src={attachment.url}
              alt={"معاينة روشتة تجريبية — " + attachment.fileName}
              width={760}
              height={520}
              unoptimized
              className="mx-auto h-auto max-h-[60vh] w-full border bg-white object-contain"
            />
            <dl className="grid gap-2 text-[11px] sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">اسم الملف</dt>
                <dd className="font-semibold text-navy" dir="ltr">{attachment.fileName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">نوع الملف</dt>
                <dd className="font-semibold text-navy" dir="ltr">{attachment.mimeType}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">التصنيف</dt>
                <dd className="font-semibold text-navy">{attachment.label}</dd>
              </div>
            </dl>
          </div>
        ) : (
          <PhNotice tone="error">لا يوجد مرفق روشتة متاح لهذا الطلب.</PhNotice>
        )}
      </PhDialog>

      <PhDialog
        open={dialog?.type === "accept"}
        title="تأكيد قبول الطلب"
        description="سيصبح قرار الصيدلية «مقبول» وتُضاف خطوة في سجل الطلب، وسينعكس القبول على طلب المريض في هذه النسخة التجريبية."
        onClose={closeDialog}
        footer={
          <>
            <PhButton variant="outline" onClick={closeDialog} disabled={busy}>إلغاء</PhButton>
            <PhButton variant="teal" onClick={confirmDialog} disabled={busy} data-autofocus>
              {busy ? "جارٍ القبول..." : "تأكيد القبول"}
            </PhButton>
          </>
        }
      >
        <p className="text-xs leading-6 text-muted-foreground">
          راجع الأصناف والروشتة وعنوان التوصيل قبل القبول. القبول هنا محاكاة ولا يمثل التزامًا بصرف أو توصيل حقيقي.
        </p>
      </PhDialog>

      <PhDialog
        open={dialog?.type === "reject"}
        title="رفض طلب المريض"
        description="الرفض ينهي مسار الطلب ولا يمكن التراجع عنه في هذه النسخة."
        onClose={closeDialog}
        footer={
          <>
            <PhButton variant="outline" onClick={closeDialog} disabled={busy}>إلغاء</PhButton>
            <PhButton variant="danger" onClick={confirmDialog} disabled={!reason.trim() || busy}>
              {busy ? "جارٍ الرفض..." : "تأكيد الرفض"}
            </PhButton>
          </>
        }
      >
        <PhField
          label="سبب الرفض (مطلوب)"
          hint="اكتب سببًا واضحًا للعرض التجريبي. يُحفظ السبب في سجل الطلب المحلي فقط."
          error={reasonError}
        >
          <PhTextarea
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (reasonError) setReasonError("");
            }}
            placeholder="مثال: الروشتة غير واضحة — بيانات تجريبية"
            aria-label="سبب رفض الطلب"
            data-autofocus
          />
        </PhField>
      </PhDialog>

      <PhDialog
        open={dialog?.type === "rx_approve"}
        title="اعتماد الروشتة (تجريبي)"
        description="لا يوجد تحقق طبي أو آلي في هذه النسخة؛ الاعتماد مجرد تغيير حالة عرض."
        onClose={closeDialog}
        footer={
          <>
            <PhButton variant="outline" onClick={closeDialog} disabled={busy}>إلغاء</PhButton>
            <PhButton variant="teal" onClick={confirmDialog} disabled={busy} data-autofocus>
              {busy ? "جارٍ الاعتماد..." : "تأكيد الاعتماد"}
            </PhButton>
          </>
        }
      >
        <PhNotice tone="warning">
          <ShieldAlert className="mt-0.5 size-3.5 shrink-0" />
          <span>الملف المعروض وهمي. لا تعتمد أي وصفة حقيقية عبر هذه الواجهة التجريبية.</span>
        </PhNotice>
      </PhDialog>

      <PhDialog
        open={dialog?.type === "rx_reject"}
        title="رفض الروشتة"
        description="سيُسجَّل سبب الرفض، ويمكن بعدها رفض الطلب كاملًا."
        onClose={closeDialog}
        footer={
          <>
            <PhButton variant="outline" onClick={closeDialog} disabled={busy}>إلغاء</PhButton>
            <PhButton variant="danger" onClick={confirmDialog} disabled={!reason.trim() || busy}>
              {busy ? "جارٍ الرفض..." : "تأكيد رفض الروشتة"}
            </PhButton>
          </>
        }
      >
        <PhField
          label="سبب رفض الروشتة (مطلوب)"
          hint="السبب لأغراض العرض فقط ولا يُرسل لأي جهة."
          error={reasonError}
        >
          <PhTextarea
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (reasonError) setReasonError("");
            }}
            placeholder="مثال: صورة غير واضحة (بيانات تجريبية)"
            aria-label="سبب رفض الروشتة"
            data-autofocus
          />
        </PhField>
      </PhDialog>

      <PhDialog
        open={dialog?.type === "status"}
        title="تأكيد تغيير حالة التنفيذ"
        description="الانتقالات أحادية الاتجاه؛ لا يمكن الرجوع لحالة سابقة في هذه النسخة."
        onClose={closeDialog}
        footer={
          <>
            <PhButton variant="outline" onClick={closeDialog} disabled={busy}>إلغاء</PhButton>
            <PhButton variant="teal" onClick={confirmDialog} disabled={busy} data-autofocus>
              {busy ? "جارٍ التحديث..." : "تأكيد تغيير الحالة"}
            </PhButton>
          </>
        }
      >
        <p className="text-xs leading-6 text-muted-foreground">
          سيتم نقل الطلب من «{STATUS_LABEL[data.status]}» إلى «
          {STATUS_LABEL[dialog?.status] ?? "—"}». سيُضاف حدث جديد إلى السجل الزمني.
        </p>
      </PhDialog>

    </>
  );
}
