/**
 * Warehouse demo dataset for w1 only. All records are fictional and clearly
 * labelled. Catalogue identity is separate from stock/pricing: inventory holds
 * quantity, reserved quantity, threshold and list price; offers only add a
 * discount window on top of the current inventory list price.
 */
import { medicines, dosageForms } from "@/lib/pharmacist/mock-data/medicines";
import { categories } from "@/lib/pharmacist/mock-data/categories";
import { offersForWarehouse } from "@/lib/pharmacist/mock-data/offers";
import { warehouses } from "@/lib/pharmacist/mock-data/warehouses";
import { getMedicine as getPatientMedicine } from "@/data/mock";

export const DEMO_WAREHOUSE_ID = "w1";
export const WAREHOUSE_STORAGE_KEY = "maros-warehouse-v2";

const WAREHOUSE = warehouses.find((w) => w.id === DEMO_WAREHOUSE_ID) ?? warehouses[0];
const SEEDED_AT = "2026-11-01T08:00:00.000Z";

export const warehouseProfileSeed = {
  id: DEMO_WAREHOUSE_ID,
  name: WAREHOUSE.nameAr,
  nameEn: WAREHOUSE.name,
  legalName: `${WAREHOUSE.nameAr} — شركة توريد تجريبية`,
  address: WAREHOUSE.address,
  area: WAREHOUSE.area,
  city: "القاهرة",
  phone: WAREHOUSE.phone,
  email: WAREHOUSE.email,
  contactPerson: WAREHOUSE.contactPerson,
  workingHours: WAREHOUSE.workingHours,
  licenseNumber: "DEMO-WH-0001",
  accountStatus: "active",
  isDemo: true,
  createdAt: "2025-01-15T10:00:00.000Z",
  updatedAt: SEEDED_AT,
};

export const warehouseSettingsSeed = {
  lowStockAlerts: true,
  newOrderAlerts: true,
  offerExpiryAlerts: true,
  weeklySummary: false,
  preferredLanguage: "ar",
  timezone: "Africa/Cairo",
  updatedAt: SEEDED_AT,
};

const offerIndex = new Map(offersForWarehouse(DEMO_WAREHOUSE_ID).map((o) => [o.medicineId, o]));

export const warehouseCatalogSeed = medicines.map((m, i) => {
  const patient = getPatientMedicine(m.id);
  const barcode = `6220000${String(10000 + i).padStart(5, "0")}`;
  return {
    id: `wm-${m.id}`,
    medicineId: m.id,
    warehouseId: DEMO_WAREHOUSE_ID,
    name: m.name,
    nameAr: m.nameAr,
    activeIngredient: m.activeIngredient,
    strength: m.strength,
    form: m.form,
    packSize: m.packSize,
    category: m.category,
    manufacturer: patient?.manufacturer ?? "غير محدد",
    barcode,
    description: `منتج دوائي تجريبي — ${m.nameAr} (${m.strength}). لا يمثل بيانات منتج حقيقية.`,
    imageUrl: "",
    requiresPrescription: Boolean(m.requiresPrescription),
    isPublished: i % 17 !== 5,
    isDemo: true,
    createdAt: SEEDED_AT,
    updatedAt: new Date(Date.parse("2026-11-28T10:00:00Z") - i * 3600000).toISOString(),
  };
});

export const warehouseInventorySeed = medicines.map((m, i) => {
  const offer = offerIndex.get(m.id);
  const quantity = offer ? offer.availableQuantity : (i * 11 + 7) % 90;
  const basePrice = offer ? offer.originalPrice ?? offer.price : Math.round((45 + ((i * 17) % 160)) * 100) / 100;
  return {
    id: `inv-${m.id}`,
    medicineId: m.id,
    warehouseId: DEMO_WAREHOUSE_ID,
    quantity,
    reservedQuantity: 0,
    minThreshold: [5, 10, 15][i % 3],
    basePrice,
    updatedAt: SEEDED_AT,
  };
});

const inventorySeedById = new Map(warehouseInventorySeed.map((i) => [i.medicineId, i]));

const TODAY = "2026-12-11";

function dateOffset(days) {
  const base = Date.parse(`${TODAY}T00:00:00Z`);
  return new Date(base + days * 86400000).toISOString().slice(0, 10);
}

export const warehouseOffersSeed = offersForWarehouse(DEMO_WAREHOUSE_ID).map((offer, i) => {
  let validFrom = dateOffset(-40);
  let validTo = dateOffset(200);
  if (i % 5 === 0) {
    validFrom = dateOffset(-90);
    validTo = dateOffset(-20);
  } else if (i % 7 === 0) {
    validFrom = dateOffset(24);
    validTo = dateOffset(180);
  } else if (i % 4 === 1) {
    validTo = dateOffset(14);
  }
  return {
    id: `wo-${offer.medicineId}`,
    medicineId: offer.medicineId,
    warehouseId: DEMO_WAREHOUSE_ID,
    discountPercentage: offer.discountPercentage ?? 0,
    minimumOrderQuantity: offer.minimumOrderQuantity ?? 1,
    validFrom,
    validTo,
    isActive: i % 11 !== 4,
    isDemo: true,
    createdAt: SEEDED_AT,
    updatedAt: SEEDED_AT,
  };
});

export const warehouseMovementsSeed = warehouseInventorySeed.flatMap((inv, i) => {
  const catalog = warehouseCatalogSeed.find((c) => c.medicineId === inv.medicineId);
  const initial = {
    id: `mv-init-${inv.medicineId}`,
    warehouseId: DEMO_WAREHOUSE_ID,
    medicineId: inv.medicineId,
    type: "initial",
    delta: inv.quantity,
    quantity: inv.quantity,
    previousQuantity: 0,
    newQuantity: inv.quantity,
    previousReserved: 0,
    newReserved: 0,
    reason: "رصيد افتتاحي تجريبي",
    at: new Date(Date.parse(SEEDED_AT) + i * 60000).toISOString(),
    user: WAREHOUSE.contactPerson,
    demo: true,
  };
  if (i !== 4) return [initial];
  return [
    initial,
    {
      id: "mv-demo-adjust-1",
      warehouseId: DEMO_WAREHOUSE_ID,
      medicineId: inv.medicineId,
      type: "adjust",
      delta: -3,
      quantity: 3,
      previousQuantity: inv.quantity + 3,
      newQuantity: inv.quantity,
      previousReserved: 0,
      newReserved: 0,
      reason: "تسوية جرد تجريبية",
      at: "2026-12-02T11:30:00.000Z",
      user: WAREHOUSE.contactPerson,
      demo: true,
    },
  ];
});

export const warehouseNotificationsSeed = [
  {
    id: "wn-welcome",
    type: "system",
    title: "مرحبًا في بوابة المخزن التجريبية",
    body: "هذه بوابة عرض ببيانات وهمية بالكامل. الطلبات الواردة تصل من مسار توريد الصيدليات الحالي.",
    href: "/warehouse/dashboard",
    createdAt: SEEDED_AT,
    read: false,
    demo: true,
  },
];

export const warehouseFilterOptions = {
  categories: categories.map((c) => ({ id: c.id, label: c.label, labelEn: c.label })),
  forms: dosageForms,
  stockStatuses: [
    { id: "available", label: "متوفر", labelEn: "Available" },
    { id: "low", label: "مخزون منخفض", labelEn: "Low stock" },
    { id: "out", label: "غير متوفر", labelEn: "Out of stock" },
  ],
};
