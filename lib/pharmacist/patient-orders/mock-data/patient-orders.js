/**
 * 20 fictional patient orders for the pharmacist-facing receiving workflow.
 *
 * `status` uses the EXISTING patient statuses from lib/store.jsx and their exact
 * meaning. `lines`, `prices`, `subtotal`, `fee`, `total` and `address` follow the
 * patient order shape. `patientId`, `pharmacyDecision`, `prescriptionReview`
 * and `events` are adapter-only demo fields pending a Backend contract.
 * Prices are snapshots from the patient catalog at seed time; they are never
 * recomputed from current offers.
 */
import { getMedicine, getOffer, getPharmacy } from "@/lib/data";
import { patients } from "./patients";

const PHARMACY_ID = "p1";
const BASE = Date.parse("2026-11-02T08:00:00Z");

/** Each entry is a deliberate scenario, not random data. */
const scenarios = [
  { id: "MR-5001", patient: 1, meds: ["m1", "m6"], status: "received", decision: "pending", day: 0, note: "طلب جديد بانتظار المراجعة" },
  { id: "MR-5002", patient: 2, meds: ["m4"], status: "awaiting_rx", decision: "pending", review: "pending", rx: false, day: 1, note: "بانتظار اختيار صورة الروشتة" },
  { id: "MR-5003", patient: 3, meds: ["m5"], status: "received", decision: "accepted", review: "approved", rx: true, day: 2, note: "روشتة معتمدة تجريبيًا" },
  { id: "MR-5004", patient: 4, meds: ["m24"], status: "awaiting_rx", decision: "pending", review: "rejected", rx: true, day: 3, note: "روشتة مرفوضة تجريبيًا" },
  { id: "MR-5005", patient: 5, meds: ["m2", "m8"], status: "received", decision: "accepted", day: 4, note: "طلب مقبول" },
  { id: "MR-5006", patient: 6, meds: ["m3"], status: "preparing", decision: "accepted", day: 5, note: "قيد التجهيز" },
  { id: "MR-5007", patient: 7, meds: ["m9"], status: "out", decision: "accepted", day: 6, note: "خرج للتوصيل — المعنى الأصلي محفوظ" },
  { id: "MR-5008", patient: 8, meds: ["m10"], status: "delivered", decision: "accepted", day: 7, note: "مكتمل" },
  { id: "MR-5009", patient: 9, meds: ["m1", "m2", "m9"], status: "received", decision: "pending", day: 8, note: "أصناف متعددة" },
  { id: "MR-5010", patient: 10, meds: ["m7"], status: "received", decision: "pending", day: 9, minimalAddress: true, note: "بيانات عنوان اختيارية ناقصة" },
  { id: "MR-5011", patient: 11, meds: ["m4"], status: "awaiting_rx", decision: "rejected", day: 10, note: "مرفوض من الصيدلية" },
  { id: "MR-5012", patient: 12, meds: ["m13"], status: "received", decision: "rejected", day: 11, note: "مرفوض من الصيدلية" },
  { id: "MR-5013", patient: 13, meds: ["m14", "m28"], status: "preparing", decision: "accepted", day: 12, note: "قيد التجهيز" },
  { id: "MR-5014", patient: 14, meds: ["m15"], status: "delivered", decision: "accepted", day: 13, note: "مكتمل" },
  { id: "MR-5015", patient: 15, meds: ["m16"], status: "out", decision: "accepted", day: 14, note: "خرج للتوصيل" },
  { id: "MR-5016", patient: 1, meds: ["m18", "m20"], status: "received", decision: "pending", day: 15, note: "طلب جديد" },
  { id: "MR-5017", patient: 2, meds: ["m21"], status: "awaiting_rx", decision: "pending", review: "approved", rx: true, day: 16, note: "روشتة معتمدة — جاهز للقبول" },
  { id: "MR-5018", patient: 3, meds: ["m23"], status: "preparing", decision: "accepted", review: "approved", rx: true, day: 17, note: "روشتة معتمدة وقيد التجهيز" },
  { id: "MR-5019", patient: 4, meds: ["m25", "m27"], status: "awaiting_rx", decision: "pending", review: "pending", rx: true, day: 18, note: "بانتظار مراجعة الروشتة" },
  { id: "MR-5020", patient: 5, meds: ["m29"], status: "delivered", decision: "accepted", day: 19, note: "مكتمل" },
];

const STATUS_CHAIN = ["awaiting_rx", "received", "preparing", "out", "delivered"];

function addressFor(index, minimal) {
  const patient = patients[index - 1];
  return {
    id: `addr-${index}`,
    label: "العنوان التجريبي",
    street: `شارع العينة ${index} — منطقة تجريبية`,
    building: minimal ? "" : String(10 + index),
    floor: minimal ? "" : String(1 + (index % 4)),
    apt: minimal ? "" : String(index + 2),
    notes: minimal ? "" : "تعليمات وهمية — لا توجد ملاحظات حقيقية",
    phone: patient.phone,
  };
}

function buildEvents({ id, requiresPrescription, rxUploaded, review, decision, status, createdAt }) {
  const events = [
    {
      id: `${id}-e0`,
      at: createdAt,
      fromStatus: null,
      toStatus: requiresPrescription ? "awaiting_rx" : "received",
      actor: "النظام التجريبي",
      note: "تم إنشاء الطلب في واجهة المريض (محاكاة).",
    },
  ];
  let time = Date.parse(createdAt);
  const start = requiresPrescription ? 0 : 1;
  const end = STATUS_CHAIN.indexOf(status);
  for (let i = start + 1; i <= end; i++) {
    time += 5 * 3600000;
    events.push({
      id: `${id}-e${events.length}`,
      at: new Date(time).toISOString(),
      fromStatus: STATUS_CHAIN[i - 1],
      toStatus: STATUS_CHAIN[i],
      actor: "الصيدلي التجريبي",
      note: "تحديث حالة تجريبي — لم يحدث إرسال حقيقي.",
    });
  }
  if (requiresPrescription && rxUploaded) {
    time += 2 * 3600000;
    events.push({
      id: `${id}-e${events.length}`,
      at: new Date(time).toISOString(),
      fromStatus: review === "pending" ? status : null,
      toStatus: review === "pending" ? status : null,
      fromReview: review === "pending" ? null : "pending",
      toReview: review === "pending" ? null : review,
      kind: review === "pending" ? "upload" : "prescription",
      actor: review === "pending" ? "النظام التجريبي" : "الصيدلي التجريبي",
      note: review === "approved" ? "تمت مراجعة الروشتة تجريبيًا بالموافقة." : review === "rejected" ? "تم رفض الروشتة تجريبيًا." : "رفع المريض روشتة تجريبية بانتظار المراجعة.",
    });
  }
  if (decision !== "pending") {
    time += 2 * 3600000;
    events.push({
      id: `${id}-e${events.length}`,
      at: new Date(time).toISOString(),
      fromStatus: status,
      toStatus: status,
      actor: "الصيدلي التجريبي",
      note: decision === "accepted" ? "تم قبول الطلب تجريبيًا." : "تم رفض الطلب تجريبيًا.",
    });
  }
  return events;
}

export const patientOrders = scenarios.map((s, i) => {
  const createdAt = new Date(BASE + s.day * 86400000 + (i % 5) * 3600000).toISOString();
  const lines = s.meds.map((medicineId) => {
    const offerId = `${PHARMACY_ID}-${medicineId}`;
    return { offerId, qty: 1 + ((i + medicineId.length) % 3) };
  });
  const prices = {};
  for (const line of lines) prices[line.offerId] = getOffer(line.offerId)?.price ?? 0;
  const subtotal = lines.reduce((sum, l) => sum + prices[l.offerId] * l.qty, 0);
  const fee = getPharmacy(PHARMACY_ID)?.deliveryFee ?? 0;
  const requiresPrescription = s.meds.some((id) => getMedicine(id)?.rx === true);
  const rxUploaded = Boolean(s.rx) && requiresPrescription;
  const review = requiresPrescription ? s.review ?? "pending" : "not_required";
  const events = buildEvents({ ...s, requiresPrescription, rxUploaded, review, createdAt });

  return {
    id: s.id,
    orderNumber: s.id,
    patientId: `pat${s.patient}`,
    pharmacyId: PHARMACY_ID,
    lines,
    prices,
    subtotal,
    fee,
    discount: 0,
    total: subtotal + fee,
    address: addressFor(s.patient, Boolean(s.minimalAddress)),
    payment: i % 3 === 0 ? "card_on_delivery" : "cash",
    status: s.status,
    pharmacyDecision: s.decision,
    decisionReason: s.decision === "rejected" ? "سبب تجريبي: صنف غير متاح مؤقتًا." : "",
    requiresPrescription,
    rxUploaded,
    attachmentId: rxUploaded ? (i % 2 === 0 ? "rx-demo-01" : "rx-demo-02") : null,
    prescriptionReview: review,
    prescriptionRejectReason: review === "rejected" ? "سبب تجريبي: صورة غير واضحة." : "",
    note: s.note,
    createdAt,
    updatedAt: events[events.length - 1].at,
    events,
    demo: true,
  };
});

export function getPatientOrder(id) {
  return patientOrders.find((o) => o.id === id || o.orderNumber === id) ?? null;
}
