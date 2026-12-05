/** Local demo notifications derived from seeded patient-order events. */
import { patientOrders } from "./patient-orders";

const find = (index) => patientOrders[index];

export const patientNotifications = [
  {
    id: "PN-001",
    category: "patient_order",
    type: "new_order",
    title: "طلب مريض جديد",
    body: `الطلب ${find(0).orderNumber} بانتظار مراجعة الصيدلية (محاكاة).`,
    orderId: find(0).id,
    createdAt: find(0).createdAt,
    read: false,
  },
  {
    id: "PN-002",
    category: "patient_order",
    type: "awaiting_rx",
    title: "طلب بانتظار الروشتة",
    body: `الطلب ${find(1).orderNumber} يحتاج مراجعة روشتة (محاكاة).`,
    orderId: find(1).id,
    createdAt: find(1).createdAt,
    read: false,
  },
  {
    id: "PN-003",
    category: "patient_order",
    type: "accepted",
    title: "تم قبول طلب مريض",
    body: `الطلب ${find(4).orderNumber} قُبل تجريبيًا.`,
    orderId: find(4).id,
    createdAt: find(4).updatedAt,
    read: false,
  },
  {
    id: "PN-004",
    category: "patient_order",
    type: "rx_review",
    title: "مراجعة روشتة مطلوبة",
    body: `الطلب ${find(18).orderNumber} لديه مرفق تجريبي بانتظار المراجعة.`,
    orderId: find(18).id,
    createdAt: find(18).createdAt,
    read: true,
  },
  {
    id: "PN-005",
    category: "patient_order",
    type: "status_update",
    title: "تحديث حالة طلب مريض",
    body: `الطلب ${find(6).orderNumber} انتقل إلى «خرج للتوصيل» (محاكاة).`,
    orderId: find(6).id,
    createdAt: find(6).updatedAt,
    read: true,
  },
];
