/** Integrity checks for the patient-order demo dataset. Pure, no I/O. */
import { getMedicine, getOffer, getPharmacy } from "@/lib/data";
import { PATIENT_STATUSES, PHARMACY_DECISIONS, PRESCRIPTION_REVIEWS, isRxBlocking } from "./patient-order-status";

export function validatePatientOrderDataset({ orders, patients, attachments }) {
  const errors = [];
  const patientIds = new Set(patients.map((p) => p.id));
  const attachmentIds = new Set(attachments.map((a) => a.id));
  const orderIds = new Set(orders.map((o) => o.id));

  if (orderIds.size !== orders.length) errors.push("معرّفات طلبات المرضى مكررة.");

  for (const o of orders) {
    if (!patientIds.has(o.patientId)) errors.push(`الطلب ${o.id} يشير إلى مريض غير موجود.`);
    if (!getPharmacy(o.pharmacyId)) errors.push(`الطلب ${o.id} يشير إلى صيدلية غير موجودة.`);
    if (!PATIENT_STATUSES.includes(o.status)) errors.push(`حالة غير معروفة في الطلب ${o.id}.`);
    if (!PHARMACY_DECISIONS.includes(o.pharmacyDecision)) errors.push(`قرار غير معروف في الطلب ${o.id}.`);
    if (!PRESCRIPTION_REVIEWS.includes(o.prescriptionReview)) errors.push(`مراجعة روشتة غير معروفة في ${o.id}.`);

    let subtotal = 0;
    if (!o.lines.length) errors.push(`الطلب ${o.id} بلا أصناف.`);

    for (const line of o.lines) {
      const offer = getOffer(line.offerId);
      if (!offer) errors.push(`الطلب ${o.id} يشير إلى عرض غير موجود.`);
      if (offer && offer.pharmacyId !== o.pharmacyId)
        errors.push(`الطلب ${o.id} يحتوي عرضًا من صيدلية أخرى.`);
      const medicineId = line.offerId.split("-")[1];
      if (!getMedicine(medicineId)) errors.push(`الطلب ${o.id} يشير إلى دواء غير موجود.`);
      if (!(o.prices[line.offerId] > 0)) errors.push(`لقطة سعر مفقودة في الطلب ${o.id}.`);
      subtotal += o.prices[line.offerId] * line.qty;
    }
    if (o.subtotal !== subtotal) errors.push(`المجموع الفرعي غير صحيح في ${o.id}.`);
    if (o.total !== subtotal + o.fee) errors.push(`الإجمالي غير صحيح في ${o.id}.`);

    if (o.requiresPrescription && o.rxUploaded && !attachmentIds.has(o.attachmentId))
      errors.push(`مرفق الروشتة غير موجود في ${o.id}.`);
    if (o.requiresPrescription && o.prescriptionReview === "approved" && !o.rxUploaded)
      errors.push(`اعتماد روشتة دون مرفق في ${o.id}.`);
    if (o.pharmacyDecision === "rejected" && ["preparing", "out", "delivered"].includes(o.status))
      errors.push(`طلب مرفوض بحالة تجهيز في ${o.id}.`);
    if (isRxBlocking(o) && ["preparing", "out", "delivered"].includes(o.status))
      errors.push(`طلب بروشتة غير معتمدة انتقل للتجهيز في ${o.id}.`);
    if (!o.events?.length) errors.push(`سجل زمني مفقود في ${o.id}.`);
  }
  return errors;
}
