/** Dataset integrity + form/cart validation. Pure functions, no I/O. */

import { ORDER_STATUSES } from "./order-status";

export function validateCartItem(offer, quantity) {
  const qty = Number(quantity);
  if (!offer) return { ok: false, error: "العرض غير موجود." };
  if (!Number.isInteger(qty) || qty < 1) return { ok: false, error: "أدخل كمية صحيحة أكبر من صفر." };
  if (offer.availability === "out_of_stock" || offer.availableQuantity <= 0)
    return { ok: false, error: "هذا العرض غير متوفر حاليًا." };
  if (qty > offer.availableQuantity)
    return { ok: false, error: `الكمية المتاحة ${offer.availableQuantity} فقط.` };
  if (qty < offer.minimumOrderQuantity)
    return { ok: false, error: `الحد الأدنى للطلب ${offer.minimumOrderQuantity}.` };
  return { ok: true, error: null };
}

export function validateProfile(profile) {
  const errors = {};
  if (!profile?.name?.trim()) errors.name = "اسم الصيدلية مطلوب.";
  if (!profile?.pharmacistName?.trim()) errors.pharmacistName = "اسم الصيدلي مطلوب.";
  if (!/^\+?[0-9\s-]{8,20}$/.test(profile?.phone?.trim() ?? "")) errors.phone = "رقم هاتف غير صالح.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile?.email?.trim() ?? "")) errors.email = "بريد إلكتروني غير صالح.";
  if (!profile?.address?.trim()) errors.address = "العنوان مطلوب.";
  if (!profile?.licenseNumber?.trim()) errors.licenseNumber = "رقم الترخيص مطلوب.";
  if (!profile?.workingHours?.trim()) errors.workingHours = "ساعات العمل مطلوبة.";
  return { ok: Object.keys(errors).length === 0, errors };
}

export function validateCreateOrder({ warehouseId, items }, offersById, warehousesById) {
  if (!warehouseId || !warehousesById[warehouseId]) return { ok: false, error: "المخزن غير صالح." };
  if (!Array.isArray(items) || items.length === 0) return { ok: false, error: "أضف صنفًا واحدًا على الأقل." };
  for (const item of items) {
    const offer = offersById[item.offerId];
    if (!offer) return { ok: false, error: "أحد العروض غير موجود." };
    if (offer.warehouseId !== warehouseId) return { ok: false, error: "كل الأصناف يجب أن تكون من مخزن واحد." };
    const check = validateCartItem(offer, item.quantity);
    if (!check.ok) return check;
  }
  return { ok: true, error: null };
}

/** Verifies relational + arithmetic integrity of the static demo dataset. */
export function validateDataset({ medicines, warehouses, offers, orders }) {
  const errors = [];
  const medicineIds = new Set(medicines.map((m) => m.id));
  const warehouseIds = new Set(warehouses.map((w) => w.id));
  const offerIds = new Set(offers.map((o) => o.id));

  if (offerIds.size !== offers.length) errors.push("معرّفات العروض مكررة.");
  for (const o of offers) {
    if (!medicineIds.has(o.medicineId)) errors.push(`العرض ${o.id} يشير إلى دواء غير موجود.`);
    if (!warehouseIds.has(o.warehouseId)) errors.push(`العرض ${o.id} يشير إلى مخزن غير موجود.`);
    if (o.availableQuantity < 0) errors.push(`الكمية سالبة في العرض ${o.id}.`);
    if (o.discountPercentage && o.originalPrice && o.originalPrice <= o.price)
      errors.push(`خصم غير متسق في العرض ${o.id}.`);
  }
  for (const order of orders) {
    if (!warehouseIds.has(order.warehouseId)) errors.push(`الطلب ${order.id} يشير إلى مخزن غير موجود.`);
    if (!ORDER_STATUSES.includes(order.status)) errors.push(`حالة غير معروفة في الطلب ${order.id}.`);
    for (const item of order.items) {
      if (!offerIds.has(item.offerId)) errors.push(`الطلب ${order.id} يشير إلى عرض غير موجود.`);
      if (!medicineIds.has(item.medicineId)) errors.push(`الطلب ${order.id} يشير إلى دواء غير موجود.`);
    }
    const expectedSubtotal = order.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const expectedTotal = order.items.reduce((s, i) => s + i.lineTotal, 0);
    if (order.subtotal !== expectedSubtotal) errors.push(`المجموع الفرعي غير صحيح في ${order.id}.`);
    if (order.total !== expectedTotal) errors.push(`الإجمالي غير صحيح في ${order.id}.`);
    if (order.discountTotal !== expectedSubtotal - expectedTotal)
      errors.push(`إجمالي الخصم غير صحيح في ${order.id}.`);
  }
  return errors;
}
