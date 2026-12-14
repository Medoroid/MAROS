// MARO Platform - Mock Data Barrel Export
// Re-exports all mock data from seeds

export * from "../seeds/demo-data.js";

// Additional mock data generators for runtime use
export function generateOrderNumber(prefix = "ORD") {
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}-${timestamp}${random}`;
}

export function generateShipmentNumber() {
  return `SHIP-${Date.now().toString().slice(-8)}`;
}

export function generateReturnNumber() {
  return `RET-${Date.now().toString().slice(-8)}`;
}

export function generateBatchNumber(medicineId) {
  const prefix = medicineId.toUpperCase().slice(0, 3);
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const seq = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}${year}${month}${seq}`;
}

// Mock notification generator
export function createMockNotification(userId, type, title, body, entityId, entityType) {
  return {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId,
    type,
    title,
    body,
    read: false,
    entityId,
    entityType,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

// Mock activity log generator
export function createMockActivityLog(userId, userName, userRole, action, entityType, entityId, entityName, oldValues, newValues) {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    userId,
    userName,
    userRole,
    action,
    entityType,
    entityId,
    entityName,
    oldValues,
    newValues,
    ipAddress: "127.0.0.1",
    userAgent: "MARO Demo Client",
    createdAt: new Date().toISOString(),
  };
}

// Mock stock movement generator
export function createMockStockMovement(inventoryItemId, type, quantity, previousQuantity, newQuantity, reason, referenceId, referenceType, performedBy) {
  return {
    id: `mov-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    inventoryItemId,
    type,
    quantity,
    previousQuantity,
    newQuantity,
    reason,
    referenceId,
    referenceType,
    performedBy,
    createdAt: new Date().toISOString(),
  };
}

// Egyptian governorates for address generation
export const EGYPT_GOVERNORATES = [
  "القاهرة", "الإسكندرية", "الجيزة", "القليوبية", "المنوفية", "الغربية", "كفر الشيخ",
  "الدقهلية", "دمياط", "بورسعيد", "الإسماعيلية", "السويس", "شمال سيناء", "جنوب سيناء",
  "البحيرة", "مطروح", "الفيوم", "بني سويف", "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان",
  "البحر الأحمر", "الوادي الجديد"
];

// Demo addresses
export const demoAddresses = [
  { id: "addr-demo-1", label: "المنزل", labelKey: "home", street: "شارع النيل — المعادي", building: "12", floor: "3", apt: "8", notes: "الباب الأزرق يمين الشقة", phone: "01001234567", isDefault: true },
  { id: "addr-demo-2", label: "العمل", labelKey: "work", street: "شارع عباس العقاد — مدينة نصر", building: "7", floor: "2", apt: "11", notes: "استلام عند البواب", phone: "01111111112", isDefault: false },
  { id: "addr-demo-3", label: "العائلة", labelKey: "family", street: "شارع التحرير — الدقي", building: "21", floor: "5", apt: "4", notes: "", phone: "01222222223", isDefault: false },
];

// Default demo patient profile
export const demoPatientProfile = {
  id: "patient-demo-1",
  email: "patient@demo.maro",
  name: "أحمد محمد",
  phone: "01001234567",
  avatar: null,
  addresses: demoAddresses,
  selectedAddressId: demoAddresses[0].id,
  favorites: ["m1", "m3", "m11", "m44"],
  searchHistory: ["بنادول", "زيرتك", "أوجمنتين", "فيتامين د"],
  notifications: [],
  createdAt: "2026-01-15T10:00:00.000Z",
  updatedAt: "2026-10-01T10:00:00.000Z",
};

// Default demo pharmacist profile
export const demoPharmacistProfile = {
  id: "pharmacist-demo-1",
  email: "pharmacist@demo.maro",
  name: "د. محمود صيدلي",
  phone: "01011111111",
  avatar: null,
  pharmacy: {
    id: "p1",
    name: "صيدلية النور",
    nameAr: "صيدلية النور",
    licenseNumber: "PH-10001",
    address: "مصر الجديدة — الكوربة",
    phone: "+20 2 2000000",
    email: "info@pharmacy1.demo",
    workingHours: "٢٤ ساعة",
  },
  notifications: [],
  createdAt: "2026-01-15T10:00:00.000Z",
  updatedAt: "2026-10-01T10:00:00.000Z",
};

// Default demo warehouse profile
export const demoWarehouseProfile = {
  id: "warehouse-demo-1",
  email: "warehouse@demo.maro",
  name: "أ. خالد مدير المخزن",
  phone: "01022222222",
  avatar: null,
  warehouse: {
    id: "w1",
    name: "Al Noor Pharmaceutical Supply",
    nameAr: "مخزن النور للتوريد الدوائي",
    licenseNumber: "WH-20001",
    address: "المنطقة الصناعية التجريبية، قطعة ١٢، القاهرة الجديدة",
    phone: "+20 2 3000000",
    email: "info@warehouse1.demo",
    workingHours: "٩ ص – ٥ م",
  },
  notifications: [],
  createdAt: "2026-01-15T10:00:00.000Z",
  updatedAt: "2026-10-01T10:00:00.000Z",
};

// Default demo admin profile
export const demoAdminProfile = {
  id: "admin-demo-1",
  email: "admin@demo.maro",
  name: "مدير النظام",
  phone: "01033333333",
  avatar: null,
  permissions: ["*"],
  createdAt: "2026-01-15T10:00:00.000Z",
  updatedAt: "2026-10-01T10:00:00.000Z",
};