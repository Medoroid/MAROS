/**
 * 12 seeded purchase orders. All prices, quantities and totals are computed
 * from the offer dataset — no hand-written numbers that could drift.
 */
import { warehouses } from "./warehouses";
import { offers } from "./offers";
import { buildDemoHistory } from "../utils/order-status";
import { formatMoney } from "../utils/pricing";

const SEED_STATUSES = [
  "pending",
  "under_review",
  "accepted",
  "rejected",
  "preparing",
  "ready",
  "completed",
  "cancelled",
  "pending",
  "accepted",
  "preparing",
  "under_review",
];

const NOTES = [
  "يرجى مراجعة الكمية قبل التجهيز.",
  "طلب تجريبي لاختبار حالة الانتظار.",
  "متابعة مخزون الصيدلية تجريبيًا.",
  "ملاحظة داخلية — بيانات وهمية.",
];

function buildOrder({ status, orderNumber, warehouseId, createdAt, itemCount, note, seedIndex }) {
  const pool = offers.filter(
    (o) =>
      o.warehouseId === warehouseId &&
      o.availability !== "out_of_stock" &&
      o.availableQuantity >= o.minimumOrderQuantity,
  );
  const chosen = pool.slice(0, itemCount);

  const items = chosen.map((o, idx) => {
    const quantity = Math.min(o.availableQuantity, Math.max(o.minimumOrderQuantity, 2 + ((seedIndex + idx * 3) % 6)));
    const unitPrice = o.price;
    const discount = o.discountPercentage ?? 0;
    const gross = unitPrice * quantity;
    return {
      offerId: o.id,
      medicineId: o.medicineId,
      quantity,
      unitPrice,
      discount,
      lineTotal: gross - Math.round((gross * discount) / 100),
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const total = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const discountTotal = subtotal - total;
  const history = buildDemoHistory(status, createdAt);

  return {
    id: orderNumber,
    orderNumber,
    pharmacyId: "pharmacy-demo-1",
    warehouseId,
    items,
    subtotal,
    discountTotal,
    total,
    status,
    notes: `${note} (${formatMoney(total)})`,
    createdAt,
    updatedAt: history[history.length - 1].at,
    statusHistory: history,
    demo: true,
  };
}

const seededOrders = SEED_STATUSES.map((status, oi) => {
  const warehouse = warehouses[oi % warehouses.length];
  const createdAt = new Date(Date.parse("2026-11-21T09:00:00Z") - oi * 36 * 3600000).toISOString();
  return buildOrder({
    status,
    orderNumber: `PO-${4801 + oi}`,
    warehouseId: warehouse.id,
    createdAt,
    itemCount: 2 + (oi % 2),
    note: NOTES[oi % NOTES.length],
    seedIndex: oi,
  });
});

/**
 * Extra demo orders for w1 so the warehouse portal can demonstrate every
 * operational state without inventing a second order model. They deliberately
 * exclude `accepted`: the existing pharmacist filter test asserts exactly two
 * accepted seed orders and no accepted w1 seeds.
 */
const W1_DEMO_STATUSES = ["pending", "under_review", "rejected", "preparing", "ready", "completed"];

const w1DemoOrders = W1_DEMO_STATUSES.map((status, i) => {
  const createdAt = new Date(Date.parse("2026-12-06T10:00:00Z") - i * 20 * 3600000).toISOString();
  return buildOrder({
    status,
    orderNumber: `PO-${4813 + i}`,
    warehouseId: "w1",
    createdAt,
    itemCount: 1 + (i % 2),
    note: "طلب عرض تجريبي لمخزن النور — بيانات وهمية",
    seedIndex: 12 + i,
  });
});

export const orders = [...seededOrders, ...w1DemoOrders];
