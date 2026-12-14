/**
 * Active demo provider for incoming patient orders. All mutations go through
 * the SEPARATE patient-orders repository and are labelled as simulations.
 * Methods are async so an HTTP provider can replace this class unchanged.
 */
import {
  patientOrders,
  patients,
  attachments,
  patientNotifications,
  getPatient,
  getAttachment,
} from "../mock-data/index";
import { getMedicine } from "@/lib/data";
import { readPatientOrdersState, writePatientOrdersState, resetPatientOrdersState } from "../repositories/patient-orders-repository";
import { syncPharmacistOrderToPatient } from "@/lib/patient-orders/bridge";
import {
  STATUS_LABEL,
  canAccept,
  canReject,
  canReviewPrescription,
  isStatusTransitionAllowed,
  isRxBlocking,
} from "../utils/patient-order-status";

const tick = () => new Promise((resolve) => setTimeout(resolve, 40));
const clone = (v) => JSON.parse(JSON.stringify(v));
const now = () => new Date().toISOString();

function withReads() {
  const state = readPatientOrdersState();
  return state.notifications
    .map((n) => ({ ...n, read: Boolean(state.reads[n.id]) || Boolean(n.read) }))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function enrich(order) {
  if (!order) return null;
  const patient = getPatient(order.patientId) ?? order.customer ?? patients[0];
  return {
    ...clone(order),
    patient,
    customer: order.customer ?? null,
    attachment: order.attachmentId ? getAttachment(order.attachmentId) : null,
    items: order.lines.map((line) => {
      const medicineId = line.medicineId || line.offerId.split("-").pop();
      const base = getMedicine(medicineId);
      const medicine = line.medicineSnapshot
        ? { ...base, ...line.medicineSnapshot, id: medicineId }
        : base;
      const unitPrice = order.prices[line.offerId] ?? 0;
      return {
        ...line,
        medicineId,
        medicine,
        unitPrice,
        lineTotal: unitPrice * line.qty,
      };
    }),
  };
}

function pushEvent(
  order,
  {
    note,
    actor = "الصيدلي التجريبي",
    from = order.status,
    to = order.status,
    fromStatus = from,
    toStatus = to,
    fromReview = null,
    toReview = null,
    kind = "status",
  },
) {
  order.events = [
    ...order.events,
    {
      id: `${order.id}-e${order.events.length}-${Date.now()}`,
      at: now(),
      fromStatus,
      toStatus,
      fromReview,
      toReview,
      kind,
      actor,
      note,
    },
  ];
  order.updatedAt = order.events[order.events.length - 1].at;
}

function notify(state, { type, title, body, orderId }) {
  state.notifications = [
    { id: `PN-${Date.now()}-${state.notifications.length}`, category: "patient_order", type, title, body, orderId, createdAt: now(), read: false },
    ...state.notifications,
  ];
}

function mutateOrder(id, mutator) {
  const next = writePatientOrdersState((draft) => {
    const index = draft.orders.findIndex((o) => o.id === id || o.orderNumber === id);
    if (index < 0) throw new Error("طلب المريض غير موجود.");
    const order = draft.orders[index];
    const result = mutator(order, draft);
    draft.orders[index] = order;
    return draft;
  });
  const updated = next.orders.find((o) => o.id === id || o.orderNumber === id);
  if (updated) syncPharmacistOrderToPatient(updated);
  return next;
}

/** Quick filters map onto the EXISTING fields; none invent a new status. */
function matchesQuick(order, quick) {
  switch (quick) {
    case "new":
      return order.pharmacyDecision === "pending";
    case "awaiting_rx":
      return (
        order.requiresPrescription &&
        order.prescriptionReview === "pending" &&
        order.pharmacyDecision !== "rejected"
      );
    case "accepted":
      return order.pharmacyDecision === "accepted";
    case "preparing":
      return order.status === "preparing";
    case "out":
      return order.status === "out";
    case "completed":
      return order.status === "delivered";
    case "rejected":
      return order.pharmacyDecision === "rejected";
    default:
      return true;
  }
}

const SORTERS = {
  date_desc: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  date_asc: (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
  total_desc: (a, b) => b.total - a.total,
  total_asc: (a, b) => a.total - b.total,
};

export class MockPatientOrdersService {
  async getPatientOrders(filters = {}) {
    await tick();
    const q = (filters.q ?? "").trim().toLowerCase();
    const { status, decision, rx, review, dateFrom, dateTo } = filters;

    const list = readPatientOrdersState().orders
      .filter((o) => {
        if (!q) return true;
        const patient = getPatient(o.patientId);
        return `${o.orderNumber} ${patient?.name ?? ""} ${patient?.phone ?? ""}`.toLowerCase().includes(q);
      })
      .filter((o) => (status ? o.status === status : true))
      .filter((o) => (decision ? o.pharmacyDecision === decision : true))
      .filter((o) => {
        if (rx === "true") return o.requiresPrescription;
        if (rx === "false") return !o.requiresPrescription;
        return true;
      })
      .filter((o) => (review ? o.prescriptionReview === review : true))
      .filter((o) => (dateFrom ? Date.parse(o.createdAt) >= Date.parse(dateFrom) : true))
      .filter((o) => (dateTo ? Date.parse(o.createdAt) <= Date.parse(`${dateTo}T23:59:59Z`) : true))
      .filter((o) => matchesQuick(o, filters.quick));

    const sorter = SORTERS[filters.sort] ?? SORTERS.date_desc;
    return [...list].sort(sorter).map(enrich);
  }

  async getPatientOrderById(id) {
    await tick();
    return enrich(readPatientOrdersState().orders.find((o) => o.id === id || o.orderNumber === id) ?? null);
  }

  async getPatientOrderSummary() {
    await tick();
    const all = readPatientOrdersState().orders;
    return {
      total: all.length,
      newOrders: all.filter((o) => o.pharmacyDecision === "pending").length,
      awaitingRx: all.filter(
        (o) =>
          o.requiresPrescription &&
          o.prescriptionReview === "pending" &&
          o.pharmacyDecision !== "rejected",
      ).length,
      accepted: all.filter((o) => o.pharmacyDecision === "accepted").length,
      received: all.filter((o) => o.status === "received").length,
      preparing: all.filter((o) => o.status === "preparing").length,
      out: all.filter((o) => o.status === "out").length,
      delivered: all.filter((o) => o.status === "delivered").length,
      outOrDelivered: all.filter((o) => ["out", "delivered"].includes(o.status)).length,
      rejected: all.filter((o) => o.pharmacyDecision === "rejected").length,
      latest: [...all].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 4).map(enrich),
    };
  }

  async getPrescriptionAttachment(orderId) {
    await tick();
    const order = readPatientOrdersState().orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!order || !order.rxUploaded) return null;
    if (order.attachmentId) return getAttachment(order.attachmentId);
    if (order.rxImageUrl) {
      return {
        id: `${order.id}-rx`,
        fileName: "patient-prescription-demo.png",
        mimeType: "image/*",
        sizeLabel: "معاينة محلية",
        label: "روشتة أرسلها المريض من بوابة المريض (تخزين تجريبي).",
        url: order.rxImageUrl,
      };
    }
    return null;
  }

  async reviewPrescription(orderId, decision, reason) {
    await tick();
    if (!["approved", "rejected"].includes(decision)) throw new Error("قرار المراجعة غير صالح.");
    if (decision === "rejected" && !String(reason ?? "").trim()) throw new Error("أدخل سبب رفض الروشتة.");
    mutateOrder(orderId, (order, draft) => {
      if (!canReviewPrescription(order)) throw new Error("لا يمكن مراجعة روشتة هذا الطلب.");
      const from = order.prescriptionReview;
      order.prescriptionReview = decision;
      order.prescriptionRejectReason = decision === "rejected" ? String(reason).trim() : "";
      pushEvent(order, {
        fromStatus: null,
        toStatus: null,
        fromReview: from,
        toReview: decision,
        kind: "prescription",
        actor: "الصيدلي التجريبي",
        note: decision === "approved" ? "تمت الموافقة على الروشتة تجريبيًا (لا مراجعة طبية حقيقية)." : "تم رفض الروشتة تجريبيًا.",
      });
      if (decision === "approved" && order.pharmacyDecision === "accepted" && order.status === "awaiting_rx") {
        const old = order.status;
        order.status = "received";
        pushEvent(order, { from: old, to: "received", note: "انتقال تلقائي إلى «تم استلام الطلب» بعد اعتماد الروشتة (محاكاة)." });
      }
      notify(draft, {
        type: decision === "approved" ? "rx_approved" : "rx_rejected",
        title: decision === "approved" ? "موافقة على روشتة تجريبية" : "رفض روشتة تجريبية",
        body: `الطلب ${order.orderNumber}: ${decision === "approved" ? "تمت المراجعة" : "تم الرفض"} في المحاكاة.`,
        orderId: order.id,
      });
    });
    return this.getPatientOrderById(orderId);
  }

  async acceptPatientOrder(orderId) {
    await tick();
    mutateOrder(orderId, (order, draft) => {
      if (!canAccept(order)) throw new Error("لا يمكن قبول هذا الطلب في حالته الحالية.");
      order.pharmacyDecision = "accepted";
      order.decisionReason = "";
      pushEvent(order, { note: "تم قبول الطلب تجريبيًا — لا يوجد إرسال حقيقي." });
      if (!isRxBlocking(order) && order.status === "awaiting_rx") {
        const old = order.status;
        order.status = "received";
        pushEvent(order, { from: old, to: "received", note: "انتقال إلى «تم استلام الطلب» بعد القبول (محاكاة)." });
      }
      notify(draft, { type: "accepted", title: "تم قبول طلب مريض", body: `الطلب ${order.orderNumber} مقبول تجريبيًا.`, orderId: order.id });
    });
    return this.getPatientOrderById(orderId);
  }

  async rejectPatientOrder(orderId, reason) {
    await tick();
    const text = String(reason ?? "").trim();
    if (!text) throw new Error("أدخل سبب رفض الطلب.");
    mutateOrder(orderId, (order, draft) => {
      if (!canReject(order)) throw new Error("لا يمكن رفض هذا الطلب في حالته الحالية.");
      order.pharmacyDecision = "rejected";
      order.decisionReason = text;
      pushEvent(order, { note: `تم رفض الطلب تجريبيًا: ${text}` });
      notify(draft, { type: "rejected", title: "تم رفض طلب مريض", body: `الطلب ${order.orderNumber} مرفوض تجريبيًا.`, orderId: order.id });
    });
    return this.getPatientOrderById(orderId);
  }

  async updatePatientOrderStatus(orderId, status) {
    await tick();
    mutateOrder(orderId, (order, draft) => {
      if (!isStatusTransitionAllowed(order, status)) throw new Error("انتقال الحالة غير مسموح به لهذا الطلب.");
      const old = order.status;
      order.status = status;
      pushEvent(order, { from: old, to: status, note: "تحديث حالة تجريبي — المعنى الأصلي للحالة محفوظ." });
      notify(draft, {
        type: "status_update",
        title: "تحديث حالة طلب مريض",
        body: `الطلب ${order.orderNumber}: ${STATUS_LABEL[old] ?? old} ← ${STATUS_LABEL[status] ?? status} (محاكاة).`,
        orderId: order.id,
      });
    });
    return this.getPatientOrderById(orderId);
  }

  async getPatientOrderHistory(orderId) {
    await tick();
    const order = readPatientOrdersState().orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    return order ? [...order.events].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) : [];
  }

  async getPatientOrderNotifications() {
    await tick();
    return withReads();
  }

  async markPatientNotificationAsRead(id) {
    await tick();
    writePatientOrdersState((draft) => {
      draft.reads[id] = true;
      return draft;
    });
  }

  async markAllPatientNotificationsAsRead() {
    await tick();
    writePatientOrdersState((draft) => {
      draft.notifications.forEach((n) => {
        draft.reads[n.id] = true;
      });
      return draft;
    });
  }

  async resetPatientOrdersDemo() {
    await tick();
    resetPatientOrdersState();
  }
}

export const patientOrderSeedCounts = {
  orders: patientOrders.length,
  patients: patients.length,
  attachments: attachments.length,
  notifications: patientNotifications.length,
};
