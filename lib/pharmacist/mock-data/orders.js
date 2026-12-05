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

export const orders = SEED_STATUSES.map((status, oi) => {
  const warehouse = warehouses[oi % warehouses.length];
  const pool = offers.filter(
    (o) =>
      o.warehouseId === warehouse.id &&
      o.availability !== "out_of_stock" &&
      o.availableQuantity >= o.minimumOrderQuantity,
  );
  const chosen = pool.slice(0, 2 + (oi % 2));

  const items = chosen.map((o, idx) => {
    const quantity = Math.min(o.availableQuantity, Math.max(o.minimumOrderQuantity, 2 + ((oi + idx * 3) % 6)));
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
  const createdAt = new Date(Date.parse("2026-11-21T09:00:00Z") - oi * 36 * 3600000).toISOString();
  const history = buildDemoHistory(status, createdAt);

  return {
    id: `PO-${4801 + oi}`,
    orderNumber: `PO-${4801 + oi}`,
    pharmacyId: "pharmacy-demo-1",
    warehouseId: warehouse.id,
    items,
    subtotal,
    discountTotal,
    total,
    status,
    notes: `${NOTES[oi % NOTES.length]} (${formatMoney(total)})`,
    createdAt,
    updatedAt: history[history.length - 1].at,
    statusHistory: history,
    demo: true,
  };
});
