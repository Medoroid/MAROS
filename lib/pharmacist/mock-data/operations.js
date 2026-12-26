/**
 * Seed datasets for the pharmacist operational modules:
 * inventory, stock movements, suppliers, pharmacy offers, shipments, and returns.
 * Deterministic demo values derived from existing medicines and warehouses.
 */
import { medicines } from "./medicines";
import { warehouses } from "./warehouses";
import { orders } from "./orders";

const SEED_QUANTITIES = [45, 8, 60, 0, 28, 6, 34, 12, 52, 5, 0, 30, 18, 9, 40, 22, 7, 36];
const SEED_PRICES = [42, 68, 55, 74, 38, 95, 110, 62, 48, 85, 130, 52, 76, 64, 90, 44, 115, 58];
const SEED_REORDER = [15, 12, 20, 10, 10, 10, 12, 15, 15, 10, 10, 10, 12, 12, 15, 10, 10, 12];

export function computeInventoryStatus(quantity, reorderPoint) {
  const qty = Number(quantity) || 0;
  const point = Number(reorderPoint) || 0;
  if (qty <= 0) return "out_of_stock";
  if (qty <= point) return "low_stock";
  return "in_stock";
}

export const seedInventory = medicines.slice(0, 18).map((m, idx) => {
  const quantity = SEED_QUANTITIES[idx];
  const price = SEED_PRICES[idx];
  const reorderPoint = SEED_REORDER[idx];
  return {
    id: `inv-${m.id}`,
    medicineId: m.id,
    name: m.name,
    nameAr: m.nameAr,
    activeIngredient: m.activeIngredient,
    strength: m.strength,
    form: m.form,
    category: m.category,
    categoryLabel: m.categoryLabel,
    quantity,
    price,
    reorderPoint,
    status: computeInventoryStatus(quantity, reorderPoint),
    updatedAt: new Date(Date.parse("2026-12-10T09:00:00Z") - idx * 6 * 3600000).toISOString(),
  };
});

export const seedStockMovements = [
  {
    id: "mov-1",
    medicineId: "m1",
    medicineNameAr: medicines[0].nameAr,
    type: "add",
    quantity: 20,
    previousQty: 25,
    newQty: 45,
    note: "توريد شحنة من مخزن النور",
    createdAt: "2026-12-10T11:30:00Z",
  },
  {
    id: "mov-2",
    medicineId: "m2",
    medicineNameAr: medicines[1].nameAr,
    type: "deduct",
    quantity: 4,
    previousQty: 12,
    newQty: 8,
    note: "صرف طلبات مرضى يومية",
    createdAt: "2026-12-10T10:15:00Z",
  },
  {
    id: "mov-3",
    medicineId: "m4",
    medicineNameAr: medicines[3].nameAr,
    type: "deduct",
    quantity: 5,
    previousQty: 5,
    newQty: 0,
    note: "نفاد الرصيد بعد آخر عملية صرف",
    createdAt: "2026-12-09T17:40:00Z",
  },
  {
    id: "mov-4",
    medicineId: "m3",
    medicineNameAr: medicines[2].nameAr,
    type: "add",
    quantity: 30,
    previousQty: 30,
    newQty: 60,
    note: "استلام طلب توريد PO-4803",
    createdAt: "2026-12-09T14:00:00Z",
  },
  {
    id: "mov-5",
    medicineId: "m6",
    medicineNameAr: medicines[5].nameAr,
    type: "adjust",
    quantity: 2,
    previousQty: 8,
    newQty: 6,
    note: "تسوية جرد دوري",
    createdAt: "2026-12-08T16:20:00Z",
  },
  {
    id: "mov-6",
    medicineId: "m10",
    medicineNameAr: medicines[9].nameAr,
    type: "deduct",
    quantity: 7,
    previousQty: 12,
    newQty: 5,
    note: "صرف روشتات الصباح",
    createdAt: "2026-12-08T11:05:00Z",
  },
];

const PAYMENT_TERMS = [
  "آجل ٣٠ يوم",
  "الدفع عند الاستلام",
  "آجل ١٥ يوم",
  "آجل ٤٥ يوم",
  "تحويل بنكي مقدم",
  "آجل ٣٠ يوم",
  "الدفع عند الاستلام",
];

const SUPPLIER_RATINGS = [4.8, 4.6, 4.5, 4.7, 4.3, 4.9, 4.4];

export const seedSuppliers = warehouses.slice(0, 7).map((w, idx) => ({
  id: w.id,
  name: w.name,
  nameAr: w.nameAr,
  city: w.area,
  address: w.address,
  phone: w.phone,
  email: w.email,
  contactPerson: w.contactPerson,
  paymentTerms: PAYMENT_TERMS[idx],
  rating: SUPPLIER_RATINGS[idx],
  isActive: w.isActive,
  notes: "مورد معتمد لتوريد الأدوية في بيانات العرض التجريبية.",
  createdAt: "2026-11-01T08:00:00Z",
}));

export const seedPharmacyOffers = [
  {
    id: "ph-off-1",
    title: "خصم المسكنات الموسمي",
    medicineId: "m1",
    discountPercent: 10,
    minQuantity: 2,
    expiresAt: "2027-02-15",
    usageCount: 34,
    isActive: true,
    createdAt: "2026-12-01T09:00:00Z",
  },
  {
    id: "ph-off-2",
    title: "عرض فيتامينات الشتاء",
    medicineId: "m3",
    discountPercent: 15,
    minQuantity: 1,
    expiresAt: "2027-01-31",
    usageCount: 51,
    isActive: true,
    createdAt: "2026-12-03T10:30:00Z",
  },
  {
    id: "ph-off-3",
    title: "تخفيض عبوات السكري",
    medicineId: "m5",
    discountPercent: 8,
    minQuantity: 2,
    expiresAt: "2027-03-01",
    usageCount: 19,
    isActive: true,
    createdAt: "2026-12-05T12:00:00Z",
  },
  {
    id: "ph-off-4",
    title: "عرض العناية بالمعدة",
    medicineId: "m7",
    discountPercent: 12,
    minQuantity: 1,
    expiresAt: "2027-01-20",
    usageCount: 12,
    isActive: false,
    createdAt: "2026-11-28T15:00:00Z",
  },
  {
    id: "ph-off-5",
    title: "خصم مستحضرات الحساسية",
    medicineId: "m9",
    discountPercent: 20,
    minQuantity: 3,
    expiresAt: "2027-02-28",
    usageCount: 27,
    isActive: true,
    createdAt: "2026-12-07T08:45:00Z",
  },
];

function buildSeedShipment(index, status, orderSource) {
  const w = warehouses.find((wh) => wh.id === orderSource.warehouseId) ?? warehouses[0];
  const items = orderSource.items.map((item) => {
    const med = medicines.find((m) => m.id === item.medicineId) ?? medicines[0];
    return {
      medicineId: item.medicineId,
      nameAr: med.nameAr,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
    };
  });
  const total = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const createdAt = new Date(Date.parse("2026-12-10T08:00:00Z") - index * 24 * 3600000).toISOString();
  return {
    id: `SHP-${9001 + index}`,
    shipmentNumber: `SHP-${9001 + index}`,
    orderId: orderSource.orderNumber,
    warehouseId: w.id,
    warehouseNameAr: w.nameAr,
    status,
    carrier: index % 2 === 0 ? "أسطول التوصيل الدوائي" : "شركة النقل السريع",
    trackingNumber: `TRK-${4410 + index}`,
    createdAt,
    estimatedDelivery: "2026-12-14",
    deliveredAt: status === "delivered" ? "2026-12-08T16:10:00Z" : null,
    items,
    total,
  };
}

export const seedShipments = [
  buildSeedShipment(0, "in_transit", orders[4] ?? orders[0]),
  buildSeedShipment(1, "shipped", orders[5] ?? orders[1]),
  buildSeedShipment(2, "pending", orders[2] ?? orders[0]),
  buildSeedShipment(3, "delivered", orders[6] ?? orders[3]),
];

export const seedReturns = [
  {
    id: "RET-3001",
    returnNumber: "RET-3001",
    shipmentId: seedShipments[3].id,
    shipmentNumber: seedShipments[3].shipmentNumber,
    warehouseId: seedShipments[3].warehouseId,
    warehouseNameAr: seedShipments[3].warehouseNameAr,
    reason: "تلف في التغليف الخارجي لعبوتين أثناء النقل",
    status: "pending",
    createdAt: "2026-12-10T13:20:00Z",
    items: seedShipments[3].items.slice(0, 1).map((i) => ({
      medicineId: i.medicineId,
      nameAr: i.nameAr,
      quantity: 1,
      unitPrice: i.unitPrice,
    })),
  },
  {
    id: "RET-3002",
    returnNumber: "RET-3002",
    shipmentId: seedShipments[1].id,
    shipmentNumber: seedShipments[1].shipmentNumber,
    warehouseId: seedShipments[1].warehouseId,
    warehouseNameAr: seedShipments[1].warehouseNameAr,
    reason: "تاريخ صلاحية قريب (أقل من 3 أشهر)",
    status: "approved",
    createdAt: "2026-12-08T11:00:00Z",
    items: seedShipments[1].items.slice(0, 1).map((i) => ({
      medicineId: i.medicineId,
      nameAr: i.nameAr,
      quantity: Math.min(2, i.quantity),
      unitPrice: i.unitPrice,
    })),
  },
  {
    id: "RET-3003",
    returnNumber: "RET-3003",
    shipmentId: seedShipments[0].id,
    shipmentNumber: seedShipments[0].shipmentNumber,
    warehouseId: seedShipments[0].warehouseId,
    warehouseNameAr: seedShipments[0].warehouseNameAr,
    reason: "زيادة غير مطلوبة عن الكمية المتفق عليها",
    status: "rejected",
    createdAt: "2026-12-06T09:45:00Z",
    items: seedShipments[0].items.slice(0, 1).map((i) => ({
      medicineId: i.medicineId,
      nameAr: i.nameAr,
      quantity: 1,
      unitPrice: i.unitPrice,
    })),
  },
];
