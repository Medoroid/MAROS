/**
 * Patient-order lifecycle for the pharmacist-facing demo adapter.
 *
 * IMPORTANT: `status` values and their meaning are copied verbatim from the
 * patient model in lib/store.jsx (statusLabel/statusSteps). This module does
 * NOT change the patient enum. `pharmacyDecision` and `prescriptionReview` are
 * separate adapter fields pending a Backend contract.
 */

export const PATIENT_STATUSES = ["awaiting_rx", "received", "preparing", "out", "delivered"];

export const STATUS_LABEL = {
  awaiting_rx: "في انتظار مراجعة الروشتة",
  received: "تم استلام الطلب",
  preparing: "الصيدلية بتجهز الطلب",
  out: "الطلب خرج للتوصيل",
  delivered: "تم تسليم الطلب",
};

export const STATUS_TONE = {
  awaiting_rx: "bg-soft-blue text-brand-blue",
  received: "bg-soft-warning text-warning",
  preparing: "bg-soft-teal text-accent-foreground",
  out: "bg-soft-blue text-brand-blue",
  delivered: "bg-soft-teal text-accent-foreground",
};

/** Meaning of each existing status, kept in one place for the UI copy. */
export const STATUS_MEANING = {
  awaiting_rx: "الطلب موقوف عند المريض لحين رفع صورة الروشتة.",
  received: "الطلب وصل إلى الصيدلية بعد استكمال بياناته.",
  preparing: "الصيدلية راجعت الطلب وبدأت تجهيز الأصناف.",
  out: "الطلب خرج للتوصيل — نفس المعنى المعتمد في واجهة المريض.",
  delivered: "تم تسليم الطلب للمريض وانتهى مساره.",
};

export const PHARMACY_DECISIONS = ["pending", "accepted", "rejected"];
export const DECISION_LABEL = { pending: "بانتظار القرار", accepted: "مقبول", rejected: "مرفوض" };
/** Short table labels; the full labels stay on the details screen. */
export const DECISION_SHORT = { pending: "جديد", accepted: "مقبول", rejected: "مرفوض" };
export const DECISION_TONE = {
  pending: "bg-soft-warning text-warning",
  accepted: "bg-soft-teal text-accent-foreground",
  rejected: "bg-soft-error text-destructive",
};

export const PRESCRIPTION_REVIEWS = ["not_required", "pending", "approved", "rejected"];
export const REVIEW_LABEL = {
  not_required: "لا يحتاج روشتة",
  pending: "بانتظار المراجعة",
  approved: "مراجَعة وموافَق عليها (تجريبي)",
  rejected: "مرفوضة (تجريبي)",
};
export const REVIEW_SHORT = {
  not_required: "لا تحتاج",
  pending: "بانتظار المراجعة",
  approved: "معتمدة",
  rejected: "مرفوضة",
};
export const REVIEW_TONE = {
  not_required: "bg-muted text-muted-foreground",
  pending: "bg-soft-warning text-warning",
  approved: "bg-soft-teal text-accent-foreground",
  rejected: "bg-soft-error text-destructive",
};

/** `out` keeps the patient-model meaning: خرج للتوصيل — no courier module here. */
const STATUS_TRANSITIONS = {
  awaiting_rx: ["received"],
  received: ["preparing"],
  preparing: ["out"],
  out: ["delivered"],
  delivered: [],
};

export const QUICK_FILTERS = [
  { key: "all", label: "كل الطلبات" },
  { key: "new", label: "جديدة" },
  { key: "awaiting_rx", label: "بانتظار الروشتة" },
  { key: "accepted", label: "مقبولة" },
  { key: "preparing", label: "قيد التجهيز" },
  { key: "out", label: "خرجت للتوصيل" },
  { key: "completed", label: "مكتملة" },
  { key: "rejected", label: "مرفوضة" },
];

export function isRxBlocking(order) {
  return Boolean(order?.requiresPrescription) && order.prescriptionReview !== "approved";
}

export function isTerminal(order) {
  return Boolean(order && ["delivered"].includes(order.status));
}

/**
 * Demo acceptance rule: a prescription-required order can only be accepted
 * after its prescription is approved. The project defines no official rule for
 * accepting an order whose prescription is still pending, so the stricter
 * reading is used and flagged for Backend confirmation (report 22 §business).
 */
export function canAccept(order) {
  if (!order || order.pharmacyDecision !== "pending") return false;
  if (["preparing", "out", "delivered"].includes(order.status)) return false;
  if (order.requiresPrescription && order.prescriptionReview !== "approved") return false;
  return true;
}

export function canReject(order) {
  if (!order || order.pharmacyDecision !== "pending") return false;
  return !["preparing", "out", "delivered"].includes(order.status);
}

export function canReviewPrescription(order) {
  if (!order || !order.requiresPrescription || !order.rxUploaded) return false;
  if (order.prescriptionReview !== "pending") return false;
  if (order.pharmacyDecision === "rejected") return false;
  return !isTerminal(order);
}

export function allowedNextStatuses(order) {
  if (!order || order.pharmacyDecision === "rejected") return [];
  if (order.pharmacyDecision !== "accepted") return [];
  if (isRxBlocking(order)) return [];
  if (order.status === "awaiting_rx" && order.prescriptionReview !== "approved") return [];
  return STATUS_TRANSITIONS[order.status] ?? [];
}

export function isStatusTransitionAllowed(order, next) {
  return allowedNextStatuses(order).includes(next);
}

/** Why the order cannot move forward, for an honest disabled state in the UI. */
export function blockedReason(order) {
  if (!order) return "";
  if (order.pharmacyDecision === "rejected") return "الطلب مرفوض؛ لا يمكن تحديث حالته.";
  if (order.pharmacyDecision === "pending") return "الطلب جديد؛ يلزم قبوله أولًا قبل تحديث حالة التجهيز.";
  if (isRxBlocking(order)) return "اعتماد الروشتة شرط لبدء التجهيز.";
  if (order.status === "delivered") return "الطلب مكتمل ولا توجد حالات تالية.";
  return "";
}
