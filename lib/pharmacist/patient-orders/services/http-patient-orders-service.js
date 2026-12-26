/**
 * Future real-API adapter for incoming patient orders. NOT active by default.
 * No fake endpoints are created. Map these paths to the real Backend contract
 * described in reports/23-patient-orders-api-integration-guide.md.
 */
import { ensureFreshToken, getAccessToken } from "@/lib/auth/http-session";

const API_URL = process.env.NEXT_PUBLIC_PHARMACIST_API_URL ?? "";

/**
 * The Backend does not expose /api/pharmacist/patient-orders/* yet (Phase-3 gap —
 * verified 404 even with a valid JWT; see docs/PHASE3_BACKEND_GAPS.md). Fail fast
 * WITHOUT a network call so the portal keeps its empty/error states and the
 * browser console stays clean. Flip to true the day the endpoints ship.
 */
const PATIENT_ORDERS_API_AVAILABLE = false;

async function request(path, options = {}) {
  if (!PATIENT_ORDERS_API_AVAILABLE) {
    throw new Error("واجهة طلبات المرضى غير مفعّلة في الباك إند بعد (فجوة المرحلة 3).");
  }
  if (!API_URL) throw new Error("NEXT_PUBLIC_PHARMACIST_API_URL غير مضبط — لا يوجد خادم فعلي بعد.");
  await ensureFreshToken().catch(() => {});
  const token = getAccessToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers ?? {}),
  };
  const response = await fetch(`${API_URL.replace(/\/$/, "")}${path}`, {
    credentials: "include",
    ...options,
    headers,
  });
  if (!response.ok) throw new Error(`طلب API فشل (${response.status})`);
  return response.json();
}

export class HttpPatientOrdersService {
  getPatientOrders(filters = {}) {
    const query = new URLSearchParams(
      Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== "" && v !== undefined)),
    ).toString();
    return request(`/pharmacist/patient-orders?${query}`);
  }
  getPatientOrderById(id) {
    return request(`/pharmacist/patient-orders/${encodeURIComponent(id)}`);
  }
  getPatientOrderSummary() {
    return request("/pharmacist/patient-orders/summary");
  }
  getPrescriptionAttachment(orderId) {
    return request(`/pharmacist/patient-orders/${encodeURIComponent(orderId)}/prescription`);
  }
  reviewPrescription(orderId, decision, reason) {
    return request(`/pharmacist/patient-orders/${encodeURIComponent(orderId)}/prescription/review`, {
      method: "POST",
      body: JSON.stringify({ decision, reason }),
    });
  }
  acceptPatientOrder(orderId) {
    return request(`/pharmacist/patient-orders/${encodeURIComponent(orderId)}/accept`, { method: "POST" });
  }
  rejectPatientOrder(orderId, reason) {
    return request(`/pharmacist/patient-orders/${encodeURIComponent(orderId)}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
  }
  updatePatientOrderStatus(orderId, status) {
    return request(`/pharmacist/patient-orders/${encodeURIComponent(orderId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }
  getPatientOrderHistory(orderId) {
    return request(`/pharmacist/patient-orders/${encodeURIComponent(orderId)}/history`);
  }
  getPatientOrderNotifications() {
    return request("/pharmacist/patient-orders/notifications");
  }
  markPatientNotificationAsRead(id) {
    return request(`/pharmacist/patient-orders/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" });
  }
  markAllPatientNotificationsAsRead() {
    return request("/pharmacist/patient-orders/notifications/read-all", { method: "PATCH" });
  }
  resetPatientOrdersDemo() {
    throw new Error("resetPatientOrdersDemo is demo-only and has no endpoint.");
  }
}
