/** Five seeded notifications derived from seeded purchase orders. */
import { orders } from "./orders";

const pick = (index) => orders[index % orders.length];

export const notifications = [
  {
    id: "N-001",
    type: "order_created",
    title: "تم إنشاء طلب توريد جديد",
    body: `الطلب ${pick(0).orderNumber} بانتظار استلام المخزن (محاكاة).`,
    orderId: pick(0).id,
    createdAt: pick(0).createdAt,
    read: false,
  },
  {
    id: "N-002",
    type: "order_accepted",
    title: "تم قبول طلب توريد",
    body: `قُبل الطلب ${pick(2).orderNumber} في المحاكاة التجريبية.`,
    orderId: pick(2).id,
    createdAt: pick(2).updatedAt,
    read: false,
  },
  {
    id: "N-003",
    type: "order_rejected",
    title: "تم رفض طلب توريد",
    body: `رُفض الطلب ${pick(3).orderNumber} في المحاكاة التجريبية.`,
    orderId: pick(3).id,
    createdAt: pick(3).updatedAt,
    read: false,
  },
  {
    id: "N-004",
    type: "status_update",
    title: "تحديث حالة الطلب",
    body: `الطلب ${pick(4).orderNumber} انتقل إلى «قيد التجهيز» (محاكاة).`,
    orderId: pick(4).id,
    createdAt: pick(4).updatedAt,
    read: true,
  },
  {
    id: "N-005",
    type: "status_update",
    title: "الطلب جاهز",
    body: `الطلب ${pick(5).orderNumber} أصبح جاهزًا في المحاكاة.`,
    orderId: pick(5).id,
    createdAt: pick(5).updatedAt,
    read: true,
  },
];
