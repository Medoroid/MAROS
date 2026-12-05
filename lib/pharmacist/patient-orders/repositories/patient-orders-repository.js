/**
 * SEPARATE persistence namespace for the patient-orders demo. It never writes
 * `maros-state-v1` (patient app) or `maros-pharmacist-v1` (warehouse purchases).
 * This is a mock-service implementation detail; UI code never imports it.
 */
import { patientOrders } from "../mock-data/patient-orders";
import { patientNotifications } from "../mock-data/notifications";

export const PATIENT_ORDERS_STORAGE_KEY = "maros-pharmacist-patient-orders-v1";

const clone = (value) => JSON.parse(JSON.stringify(value));

function defaultState() {
  return {
    orders: clone(patientOrders),
    notifications: clone(patientNotifications),
    reads: {},
  };
}

function sanitize(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== "object") return base;
  return {
    orders: Array.isArray(raw.orders) && raw.orders.length ? clone(raw.orders) : base.orders,
    notifications: Array.isArray(raw.notifications) ? clone(raw.notifications) : base.notifications,
    reads: raw.reads && typeof raw.reads === "object" ? raw.reads : {},
  };
}

export function readPatientOrdersState() {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = window.localStorage.getItem(PATIENT_ORDERS_STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : defaultState();
  } catch {
    return defaultState();
  }
}

export function writePatientOrdersState(mutator) {
  const draft = clone(readPatientOrdersState());
  const result = mutator(draft);
  const next = result === undefined ? draft : result;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PATIENT_ORDERS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* keep in-memory state */
    }
  }
  return clone(next);
}

export function resetPatientOrdersState() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(PATIENT_ORDERS_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
  return defaultState();
}
