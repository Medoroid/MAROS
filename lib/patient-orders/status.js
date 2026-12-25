export const PATIENT_ORDER_STATUS = {
  awaiting_rx: { label: "بانتظار الروشتة", variant: "warning", step: 0 },
  placed: { label: "تم الاستلام", variant: "info", step: 1 },
  received: { label: "تم الاستلام", variant: "info", step: 1 },
  preparing: { label: "قيد التجهيز", variant: "teal", step: 2 },
  out: { label: "خرج للتوصيل", variant: "teal", step: 3 },
  fulfilled: { label: "تم التسليم", variant: "success", step: 4 },
  delivered: { label: "تم التسليم", variant: "success", step: 4 },
  cancelled: { label: "ملغي", variant: "destructive", step: -1 },
  rejected: { label: "مرفوض", variant: "destructive", step: -1 },
};

export function statusMeta(status) {
  return PATIENT_ORDER_STATUS[status] || { label: status || "غير معروف", variant: "outline", step: 0 };
}

export const ACTIVE_PATIENT_ORDER_STATUSES = ["awaiting_rx", "placed", "received", "preparing", "out"];
