/**
 * Purchase-order status model. Demo-only: every status change is a local
 * simulation and is labelled as such in the UI. Transitions follow the
 * approved business sequence; illegal transitions are rejected here.
 */

export const ORDER_STATUSES = [
  "pending",
  "under_review",
  "accepted",
  "rejected",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

export const STATUS_LABEL = {
  pending: "قيد الانتظار",
  under_review: "تحت المراجعة",
  accepted: "مقبول",
  rejected: "مرفوض",
  preparing: "قيد التجهيز",
  ready: "جاهز",
  completed: "مكتمل",
  cancelled: "ملغي",
};

export const STATUS_TONE = {
  pending: "bg-soft-warning text-warning",
  under_review: "bg-soft-blue text-brand-blue",
  accepted: "bg-soft-teal text-accent-foreground",
  rejected: "bg-soft-error text-destructive",
  preparing: "bg-soft-blue text-brand-blue",
  ready: "bg-soft-teal text-accent-foreground",
  completed: "bg-soft-teal text-accent-foreground",
  cancelled: "bg-muted text-muted-foreground",
};

const MAIN_FLOW = ["pending", "under_review", "accepted", "preparing", "ready", "completed"];

export const ALLOWED_TRANSITIONS = {
  pending: ["under_review", "cancelled"],
  under_review: ["accepted", "rejected", "cancelled"],
  accepted: ["preparing", "cancelled"],
  rejected: [],
  preparing: ["ready", "cancelled"],
  ready: ["completed"],
  completed: [],
  cancelled: [],
};

export const STATUS_NOTE = {
  pending: "تم إنشاء الطلب محليًا وبانتظار استلام المخزن (محاكاة).",
  under_review: "الطلب تحت المراجعة في المحاكاة التجريبية.",
  accepted: "تم قبول الطلب في المحاكاة التجريبية.",
  rejected: "تم رفض الطلب في المحاكاة التجريبية.",
  preparing: "جاري تجهيز الأصناف في المحاكاة التجريبية.",
  ready: "أصبح الطلب جاهزًا في المحاكاة التجريبية.",
  completed: "اكتمل الطلب في المحاكاة التجريبية.",
  cancelled: "تم إلغاء الطلب في المحاكاة التجريبية.",
};

export function nextStatuses(status) {
  return ALLOWED_TRANSITIONS[status] ?? [];
}

export function canCancel(status) {
  return nextStatuses(status).includes("cancelled");
}

export function isTransitionAllowed(from, to) {
  return Boolean(from) && nextStatuses(from).includes(to);
}

/** Deterministic history used by the seeded demo orders. */
export function buildDemoHistory(status, createdAt) {
  const start = Date.parse(createdAt);
  const chain =
    status === "rejected"
      ? ["pending", "under_review", "rejected"]
      : status === "cancelled"
        ? ["pending", "cancelled"]
        : MAIN_FLOW.slice(0, MAIN_FLOW.indexOf(status) + 1);
  return chain.map((step, i) => ({
    status: step,
    at: new Date(start + i * 5 * 3600000).toISOString(),
    note: STATUS_NOTE[step],
    demo: true,
  }));
}
