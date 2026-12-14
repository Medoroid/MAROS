"use client";

/**
 * Demo bridge between the patient app order store and the pharmacist incoming
 * orders store. It deliberately keeps the two services and models separate:
 * this module only translates the patient snapshot into the receiving model.
 */
import { writePatientOrdersState, readPatientOrdersState } from "@/lib/pharmacist/patient-orders/repositories/patient-orders-repository";

const PATIENT_ORDERS_BASE = "maros-patient-orders-v1";

function patientKey(email) {
  return `${PATIENT_ORDERS_BASE}:${String(email || "patient@demo.maro").toLowerCase()}`;
}

function readJson(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* demo storage can be unavailable in private mode */
  }
}

function toEvents(order) {
  return (order.statusHistory || []).map((event, index) => ({
    id: `${order.id}-pe-${index}`,
    at: event.at,
    fromStatus: index > 0 ? order.statusHistory[index - 1].status : null,
    toStatus: event.status,
    kind: "status",
    actor: event.by === "patient" ? "المريض" : "النظام التجريبي",
    note: event.note || "",
  }));
}

export function toPharmacistOrder(order, profile) {
  const items = (order.items || []).map((item, index) => ({
    offerId: item.offerId,
    qty: item.quantity,
    medicineId: item.medicineId,
    medicineSnapshot: order.itemSnapshots?.[index] || null,
  }));
  const prices = {};
  items.forEach((item) => {
    const source = order.items.find((line) => line.offerId === item.offerId);
    prices[item.offerId] = source?.effectiveUnitPrice ?? source?.unitPrice ?? 0;
  });
  const patient = order.patient || {
    id: profile?.id || order.patientId,
    name: profile?.name || "مريض تجريبي",
    phone: profile?.phone || order.address?.phone || "",
    email: profile?.email || "",
  };
  const requiresPrescription = Boolean(order.requiresPrescription);
  const review = requiresPrescription
    ? order.rxUploaded
      ? "pending"
      : "pending"
    : "not_required";

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    patientId: order.patientId,
    customer: patient,
    pharmacyId: order.pharmacyId,
    lines: items,
    prices,
    subtotal: order.subtotal,
    fee: order.deliveryFee,
    discount: order.discountTotal,
    total: order.total,
    address: order.address,
    payment: order.paymentMethod,
    status: order.status,
    pharmacyDecision: order.status === "cancelled" ? "rejected" : "pending",
    decisionReason: order.status === "cancelled" ? "ألغى المريض الطلب." : "",
    requiresPrescription,
    rxUploaded: Boolean(order.rxUploaded),
    attachmentId: null,
    prescriptionReview: review,
    prescriptionRejectReason: "",
    note: order.notes || "",
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    events: toEvents(order),
    demo: true,
    source: "patient-app",
  };
}

export function addOrderToPharmacistQueue(order, profile) {
  if (typeof window === "undefined" || !order?.id) return;
  const mapped = toPharmacistOrder(order, profile);
  writePatientOrdersState((draft) => {
    if (!draft.orders.some((entry) => entry.id === mapped.id || entry.orderNumber === mapped.orderNumber)) {
      draft.orders = [mapped, ...draft.orders];
      draft.notifications = [
        {
          id: `PN-${Date.now()}-${draft.notifications.length}`,
          category: "patient_order",
          type: "patient_order_new",
          title: "طلب مريض جديد",
          body: `وصل طلب جديد ${mapped.orderNumber} من ${mapped.customer?.name || "مريض"}.`,
          orderId: mapped.id,
          createdAt: new Date().toISOString(),
          read: false,
        },
        ...draft.notifications,
      ];
    }
    return draft;
  });
}

/** Push a patient-side cancellation or prescription update into the queue. */
export function syncPatientOrderToPharmacist(order) {
  if (typeof window === "undefined" || !order?.id) return;
  const current = readPatientOrdersState().orders.find(
    (entry) => entry.id === order.id || entry.orderNumber === order.orderNumber
  );
  if (!current) {
    addOrderToPharmacistQueue(order);
    return;
  }
  writePatientOrdersState((draft) => {
    const target = draft.orders.find((entry) => entry.id === order.id || entry.orderNumber === order.orderNumber);
    if (!target) return draft;
    target.rxUploaded = Boolean(order.rxUploaded);
    target.updatedAt = order.updatedAt;
    if (order.status === "cancelled") {
      target.pharmacyDecision = "rejected";
      target.decisionReason = "ألغى المريض الطلب.";
      target.events = [
        ...(target.events || []),
        {
          id: `${target.id}-cancel-${Date.now()}`,
          at: order.updatedAt,
          fromStatus: target.status,
          toStatus: target.status,
          kind: "status",
          actor: "المريض",
          note: "ألغى المريض الطلب من بوابة المريض.",
        },
      ];
    }
    return draft;
  });
}

/** Mirror a pharmacist status change back to the patient's order timeline. */
export function syncPharmacistOrderToPatient(pharmacistOrder) {
  if (typeof window === "undefined" || !pharmacistOrder?.id) return;
  const email = pharmacistOrder.customer?.email || pharmacistOrder.patient?.email;
  if (!email) return;
  const key = patientKey(email);
  const orders = readJson(key, []);
  const index = orders.findIndex(
    (order) => order.id === pharmacistOrder.id || order.orderNumber === pharmacistOrder.orderNumber
  );
  if (index === -1) return;
  const order = orders[index];
  const mappedStatus = pharmacistOrder.pharmacyDecision === "rejected" ? "rejected" : pharmacistOrder.status;
  if (order.status === mappedStatus) {
    orders[index] = {
      ...order,
      rxUploaded: Boolean(pharmacistOrder.rxUploaded),
      updatedAt: pharmacistOrder.updatedAt || order.updatedAt,
    };
    writeJson(key, orders);
    return;
  }
  const at = new Date().toISOString();
  orders[index] = {
    ...order,
    status: mappedStatus,
    rxUploaded: Boolean(pharmacistOrder.rxUploaded),
    statusHistory: [
      ...(order.statusHistory || []),
      {
        status: mappedStatus,
        at,
        note:
          pharmacistOrder.pharmacyDecision === "rejected"
            ? pharmacistOrder.decisionReason || "تم رفض الطلب من الصيدلية."
            : "تم تحديث حالة الطلب من الصيدلية.",
        by: "pharmacy",
      },
    ],
    updatedAt: at,
  };
  writeJson(key, orders);

  const notificationsKey = `maros-patient-notifications-v1:${email.toLowerCase()}`;
  const notifications = readJson(notificationsKey, []);
  writeJson(notificationsKey, [
    {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: pharmacistOrder.customer?.id || order.patientId,
      type:
        mappedStatus === "rejected"
          ? "order_rejected"
          : mappedStatus === "out"
            ? "order_shipped"
            : mappedStatus === "delivered"
              ? "order_delivered"
              : "order_accepted",
      title:
        mappedStatus === "rejected"
          ? "تم رفض طلبك"
          : mappedStatus === "out"
            ? "طلبك في الطريق"
            : mappedStatus === "delivered"
              ? "تم تسليم طلبك"
              : "تم تحديث حالة طلبك",
      body: `الطلب ${order.orderNumber}: ${
        pharmacistOrder.pharmacyDecision === "rejected"
          ? pharmacistOrder.decisionReason || "تم رفض الطلب من الصيدلية."
          : "تم تحديث حالة الطلب من الصيدلية."
      }`,
      read: false,
      entityId: order.id,
      entityType: "order",
      createdAt: at,
      updatedAt: at,
    },
    ...notifications,
  ]);
}
