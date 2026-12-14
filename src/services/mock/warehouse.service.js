"use client";

import {
  medicines,
  warehouses,
  pharmacyInventory,
  warehouseInventory,
  offers,
  priceRecords,
  categories,
  demoWarehouseProfile,
  getMedicine,
  getWarehouse,
  getPharmacy,
  getOffer,
  getOffersForMedicine,
} from "@/data/mock";
import { createMockNotification, createMockStockMovement, generateOrderNumber, generateShipmentNumber, generateReturnNumber, generateBatchNumber } from "@/data/mock";

/**
 * Mock Warehouse Service Implementation
 * Full B2B management: catalog, inventory, pricing, offers, orders, shipments, returns, customers
 */

const STORAGE_KEYS = {
  WAREHOUSE_CATALOG: "maros-warehouse-catalog-v1",
  WAREHOUSE_INVENTORY: "maros-warehouse-inventory-v1",
  WAREHOUSE_PRICING: "maros-warehouse-pricing-v1",
  WAREHOUSE_OFFERS: "maros-warehouse-offers-v1",
  WAREHOUSE_ORDERS: "maros-warehouse-orders-v1",
  WAREHOUSE_SHIPMENTS: "maros-warehouse-shipments-v1",
  WAREHOUSE_RETURNS: "maros-warehouse-returns-v1",
  WAREHOUSE_CUSTOMERS: "maros-warehouse-customers-v1",
  WAREHOUSE_NOTIFICATIONS: "maros-warehouse-notifications-v1",
  WAREHOUSE_PROFILE: "maros-warehouse-profile-v1",
  WAREHOUSE_SETTINGS: "maros-warehouse-settings-v1",
  WAREHOUSE_STOCK_MOVEMENTS: "maros-warehouse-stock-movements-v1",
  WAREHOUSE_BATCHES: "maros-warehouse-batches-v1",
};

function getStored(key, defaultValue) {
  if (typeof window === "undefined") return defaultValue;
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setStored(key, value) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn(`Failed to store ${key}:`, e);
  }
}

function generateId(prefix = "id") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function calculateEffectivePrice(price, discountPercentage, discountFlat) {
  let p = price;
  if (discountPercentage) p = p * (1 - discountPercentage / 100);
  if (discountFlat) p = p - discountFlat;
  return Math.max(0, Math.round(p * 100) / 100);
}

// Initialize demo data
function initializeDemoData() {
  if (!getStored(STORAGE_KEYS.WAREHOUSE_CATALOG)) {
    // Catalog is the global medicines list
    setStored(STORAGE_KEYS.WAREHOUSE_CATALOG, medicines);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_INVENTORY)) {
    setStored(STORAGE_KEYS.WAREHOUSE_INVENTORY, warehouseInventory);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_PRICING)) {
    setStored(STORAGE_KEYS.WAREHOUSE_PRICING, priceRecords);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_OFFERS)) {
    const warehouseOffers = offers.filter((o) => o.warehouseId === "w1").map((offer) => ({
      ...offer,
      id: `woffer-${offer.id}`,
      name: `عرض ${getMedicine(offer.medicineId)?.nameAr}`,
      nameAr: `عرض ${getMedicine(offer.medicineId)?.nameAr}`,
      description: "خصم موسمي",
      descriptionAr: "خصم موسمي",
      discountPercentage: offer.discountPercentage || 10,
      discountFlat: offer.discountFlat || 0,
      minQuantity: 10,
      maxQuantity: 100,
      validFrom: "2026-10-01",
      validTo: "2026-12-31",
      isActive: true,
      applicablePharmacies: [],
      applicableSegments: [],
      usageCount: 0,
      maxUsage: 1000,
      createdAt: "2026-10-01T00:00:00.000Z",
      updatedAt: "2026-10-01T00:00:00.000Z",
    }));
    setStored(STORAGE_KEYS.WAREHOUSE_OFFERS, warehouseOffers);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_ORDERS)) {
    const demoOrders = [
      {
        id: "PO-20261015001",
        orderNumber: "PO-20261015001",
        pharmacyId: "pharmacy-demo-1",
        warehouseId: "w1",
        items: [
          { offerId: "offer-w1-m1", medicineId: "m1", quantity: 50, unitPrice: 65, discount: 5, lineTotal: 3087.5 },
          { offerId: "offer-w1-m2", medicineId: "m2", quantity: 30, unitPrice: 42, discount: 5, lineTotal: 1197 },
        ],
        subtotal: 4572.5,
        discountTotal: 288,
        total: 4284.5,
        status: "delivered",
        notes: "طلب شهري دوري",
        createdAt: "2026-10-15T10:00:00.000Z",
        updatedAt: "2026-10-20T14:00:00.000Z",
        statusHistory: [
          { status: "submitted", at: "2026-10-15T10:00:00.000Z", note: "تم إرسال الطلب", by: "pharmacist" },
          { status: "accepted", at: "2026-10-15T11:00:00.000Z", note: "تم قبول الطلب", by: "warehouse" },
          { status: "preparing", at: "2026-10-16T09:00:00.000Z", note: "جاري التجهيز", by: "warehouse" },
          { status: "ready_to_ship", at: "2026-10-17T10:00:00.000Z", note: "جاهز للشحن", by: "warehouse" },
          { status: "shipped", at: "2026-10-18T08:00:00.000Z", note: "تم الشحن", by: "warehouse" },
          { status: "delivered", at: "2026-10-20T14:00:00.000Z", note: "تم التسليم", by: "driver" },
        ],
      },
      {
        id: "PO-20261020002",
        orderNumber: "PO-20261020002",
        pharmacyId: "pharmacy-demo-1",
        warehouseId: "w1",
        items: [
          { offerId: "offer-w1-m11", medicineId: "m11", quantity: 20, unitPrice: 75, discount: 10, lineTotal: 1350 },
        ],
        subtotal: 1500,
        discountTotal: 150,
        total: 1350,
        status: "preparing",
        notes: "طلب عاجل",
        createdAt: "2026-10-20T09:00:00.000Z",
        updatedAt: "2026-10-21T10:00:00.000Z",
        statusHistory: [
          { status: "submitted", at: "2026-10-20T09:00:00.000Z", note: "تم إرسال الطلب", by: "pharmacist" },
          { status: "accepted", at: "2026-10-20T09:30:00.000Z", note: "تم قبول الطلب", by: "warehouse" },
          { status: "preparing", at: "2026-10-21T10:00:00.000Z", note: "جاري التجهيز", by: "warehouse" },
        ],
      },
      {
        id: "PO-20261022003",
        orderNumber: "PO-20261022003",
        pharmacyId: "pharmacy-demo-1",
        warehouseId: "w1",
        items: [
          { offerId: "offer-w1-m35", medicineId: "m35", quantity: 10, unitPrice: 155, discount: 5, lineTotal: 1472.5 },
        ],
        subtotal: 1550,
        discountTotal: 77.5,
        total: 1472.5,
        status: "rejected",
        notes: "أوجمنتين 1جم",
        createdAt: "2026-10-22T14:00:00.000Z",
        updatedAt: "2026-10-22T15:00:00.000Z",
        statusHistory: [
          { status: "submitted", at: "2026-10-22T14:00:00.000Z", note: "تم إرسال الطلب", by: "pharmacist" },
          { status: "rejected", at: "2026-10-22T15:00:00.000Z", note: "نفاد الكمية من المخزن", by: "warehouse" },
        ],
      },
      {
        id: "PO-20261025004",
        orderNumber: "PO-20261025004",
        pharmacyId: "p2",
        warehouseId: "w1",
        items: [
          { offerId: "offer-w1-m1", medicineId: "m1", quantity: 30, unitPrice: 65, discount: 5, lineTotal: 1852.5 },
          { offerId: "offer-w1-m3", medicineId: "m3", quantity: 15, unitPrice: 60, discount: 0, lineTotal: 900 },
        ],
        subtotal: 2752.5,
        discountTotal: 97.5,
        total: 2655,
        status: "submitted",
        notes: "طلب جديد",
        createdAt: "2026-10-25T11:00:00.000Z",
        updatedAt: "2026-10-25T11:00:00.000Z",
        statusHistory: [
          { status: "submitted", at: "2026-10-25T11:00:00.000Z", note: "تم إرسال الطلب", by: "pharmacist" },
        ],
      },
    ];
    setStored(STORAGE_KEYS.WAREHOUSE_ORDERS, demoOrders);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_SHIPMENTS)) {
    const demoShipments = [
      {
        id: "SHIP-20261018001",
        shipmentNumber: "SHIP-20261018001",
        orderId: "PO-20261015001",
        pharmacyId: "pharmacy-demo-1",
        warehouseId: "w1",
        items: [
          { id: "ship-item-1", medicineId: "m1", quantity: 50, batchNumber: "PAN2610001", expiryDate: "2027-10-01" },
          { id: "ship-item-2", medicineId: "m2", quantity: 30, batchNumber: "BRU2610002", expiryDate: "2027-08-15" },
        ],
        status: "delivered",
        statusHistory: [
          { status: "preparing", at: "2026-10-17T10:00:00.000Z", note: "جاري التجهيز", by: "warehouse" },
          { status: "ready", at: "2026-10-17T14:00:00.000Z", note: "جاهز للشحن", by: "warehouse" },
          { status: "shipped", at: "2026-10-18T08:00:00.000Z", note: "تم الشحن", by: "warehouse" },
          { status: "delivered", at: "2026-10-20T14:00:00.000Z", note: "تم التسليم", by: "driver" },
        ],
        carrier: "أرamex",
        trackingNumber: "ARM123456789",
        shippedAt: "2026-10-18T08:00:00.000Z",
        estimatedDelivery: "2026-10-20T18:00:00.000Z",
        deliveredAt: "2026-10-20T14:00:00.000Z",
        createdAt: "2026-10-17T10:00:00.000Z",
        updatedAt: "2026-10-20T14:00:00.000Z",
      },
    ];
    setStored(STORAGE_KEYS.WAREHOUSE_SHIPMENTS, demoShipments);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_RETURNS)) {
    const demoReturns = [
      {
        id: "RET-20261018001",
        returnNumber: "RET-20261018001",
        originalOrderId: "PO-20261015001",
        pharmacyId: "pharmacy-demo-1",
        warehouseId: "w1",
        items: [
          { id: "ret-item-1", medicineId: "m1", originalQuantity: 50, returnQuantity: 5, unitPrice: 65, lineTotal: 325, batchNumber: "PAN2610001", expiryDate: "2027-10-01" },
        ],
        reason: "damaged",
        reasonDetails: "بعض العلب تالفة أثناء النقل",
        status: "restocked",
        statusHistory: [
          { status: "requested", at: "2026-10-18T10:00:00.000Z", note: "طلب إرجاع", by: "pharmacist" },
          { status: "approved", at: "2026-10-18T11:00:00.000Z", note: "تم قبول الإرجاع", by: "warehouse" },
          { status: "received", at: "2026-10-20T10:00:00.000Z", note: "تم استلام المرتجع", by: "warehouse" },
          { status: "inspected", at: "2026-10-20T14:00:00.000Z", note: "تم الفحص - 5 تالفة", by: "warehouse" },
          { status: "restocked", at: "2026-10-20T15:00:00.000Z", note: "تم إتلاف التالف", by: "warehouse" },
        ],
        requestedBy: "pharmacist-demo-1",
        reviewedBy: "warehouse-demo-1",
        reviewedAt: "2026-10-18T11:00:00.000Z",
        inspectionResult: "partial",
        inspectionNotes: "5 علب تالفة، الباقي سليم",
        inspectedBy: "warehouse-demo-1",
        inspectedAt: "2026-10-20T14:00:00.000Z",
        createdAt: "2026-10-18T10:00:00.000Z",
        updatedAt: "2026-10-20T15:00:00.000Z",
      },
    ];
    setStored(STORAGE_KEYS.WAREHOUSE_RETURNS, demoReturns);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_CUSTOMERS)) {
    const demoCustomers = [
      {
        pharmacyId: "pharmacy-demo-1",
        pharmacy: getPharmacy("pharmacy-demo-1"),
        segment: "gold",
        totalOrders: 15,
        totalSpent: 45000,
        lastOrderAt: "2026-10-20T09:00:00.000Z",
        creditLimit: 50000,
        currentBalance: 5000,
        paymentTerms: 30,
        preferredCategories: ["pain", "cold", "heart"],
        notes: "عميل مميز - دفع منتظم",
      },
      {
        pharmacyId: "p2",
        pharmacy: getPharmacy("p2"),
        segment: "silver",
        totalOrders: 8,
        totalSpent: 18000,
        lastOrderAt: "2026-10-18T14:00:00.000Z",
        creditLimit: 20000,
        currentBalance: 2000,
        paymentTerms: 15,
        preferredCategories: ["pain", "vitamins"],
        notes: "",
      },
      {
        pharmacyId: "p3",
        pharmacy: getPharmacy("p3"),
        segment: "bronze",
        totalOrders: 3,
        totalSpent: 5000,
        lastOrderAt: "2026-10-10T10:00:00.000Z",
        creditLimit: 10000,
        currentBalance: 0,
        paymentTerms: 7,
        preferredCategories: ["antibiotic"],
        notes: "عميل جديد",
      },
    ];
    setStored(STORAGE_KEYS.WAREHOUSE_CUSTOMERS, demoCustomers);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_NOTIFICATIONS)) {
    setStored(STORAGE_KEYS.WAREHOUSE_NOTIFICATIONS, []);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_PROFILE)) {
    setStored(STORAGE_KEYS.WAREHOUSE_PROFILE, demoWarehouseProfile);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_SETTINGS)) {
    setStored(STORAGE_KEYS.WAREHOUSE_SETTINGS, {
      notifications: { email: true, sms: true, newOrder: true, orderStatus: true, lowStock: true, expiry: true, returns: true },
      branches: [],
      users: [{ id: "warehouse-demo-1", name: "أ. خالد مدير المخزن", email: "warehouse@demo.maro", role: "manager", active: true }],
    });
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_STOCK_MOVEMENTS)) {
    setStored(STORAGE_KEYS.WAREHOUSE_STOCK_MOVEMENTS, []);
  }
  if (!getStored(STORAGE_KEYS.WAREHOUSE_BATCHES)) {
    // Generate batches from inventory
    const batches = warehouseInventory.map((inv) => ({
      id: `batch-${inv.id}`,
      medicineId: inv.medicineId,
      warehouseId: inv.warehouseId,
      batchNumber: inv.batchNumber,
      manufactureDate: inv.manufactureDate,
      expiryDate: inv.expiryDate,
      receivedQuantity: inv.quantity,
      availableQuantity: inv.availableQuantity,
      costPrice: inv.costPrice,
      supplierId: "supplier-demo-1",
      supplierName: "مورد تجريبي",
      location: inv.location,
      qualityStatus: "approved",
      qualityNotes: "",
      qualityCheckedBy: "warehouse-demo-1",
      qualityCheckedAt: new Date().toISOString(),
      createdAt: inv.createdAt,
      updatedAt: inv.updatedAt,
    }));
    setStored(STORAGE_KEYS.WAREHOUSE_BATCHES, batches);
  }
}

initializeDemoData();

class MockWarehouseService {
  // ============================================================================
  // Dashboard
  // ============================================================================

  async getDashboard() {
    await this.delay(200);

    const catalog = getStored(STORAGE_KEYS.WAREHOUSE_CATALOG);
    const inventory = getStored(STORAGE_KEYS.WAREHOUSE_INVENTORY);
    const orders = getStored(STORAGE_KEYS.WAREHOUSE_ORDERS);
    const shipments = getStored(STORAGE_KEYS.WAREHOUSE_SHIPMENTS);
    const offersList = getStored(STORAGE_KEYS.WAREHOUSE_OFFERS);
    const customers = getStored(STORAGE_KEYS.WAREHOUSE_CUSTOMERS);
    const notifications = getStored(STORAGE_KEYS.WAREHOUSE_NOTIFICATIONS);

    const totalMedicines = catalog.length;
    const totalInventoryValue = inventory.reduce((sum, item) => sum + item.availableQuantity * item.sellPrice, 0);
    const lowStockCount = inventory.filter((i) => i.isLowStock).length;
    const expiringSoonCount = inventory.filter((i) => i.isExpiringSoon).length;
    const totalPharmacies = customers.length;
    const pendingOrders = orders.filter((o) => o.status === "submitted").length;
    const preparingOrders = orders.filter((o) => o.status === "preparing").length;
    const shippedOrders = orders.filter((o) => o.status === "shipped").length;
    const activeOffers = offersList.filter((o) => o.isActive && new Date(o.validTo) >= new Date()).length;
    const totalSales = orders.filter((o) => o.status === "delivered").reduce((sum, o) => sum + o.total, 0);

    return {
      metrics: {
        totalMedicines,
        totalInventoryValue,
        lowStockCount,
        expiringSoonCount,
        totalPharmacies,
        pendingOrders,
        preparingOrders,
        shippedOrders,
        activeOffers,
        totalSales,
      },
      recentOrders: [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5),
      recentActivity: [],
      alerts: [
        { type: "low_stock", count: lowStockCount, message: `${lowStockCount} أصناف وصلت للحد الأدنى` },
        { type: "expiring", count: expiringSoonCount, message: `${expiringSoonCount} أصناف أوشكت على الانتهاء` },
        { type: "pending_order", count: pendingOrders, message: `${pendingOrders} طلبات بانتظار المراجعة` },
      ],
      chartData: [
        { label: "المبيعات", value: totalSales },
        { label: "الطلبات", value: orders.length },
        { label: "الصيدليات", value: totalPharmacies },
        { label: "الأصناف", value: totalMedicines },
      ],
    };
  }

  // ============================================================================
  // Medicine Catalog
  // ============================================================================

  async getCatalog(filters = {}) {
    await this.delay(150);
    const { search, category, page = 1, limit = 20 } = filters;
    let catalog = getStored(STORAGE_KEYS.WAREHOUSE_CATALOG);

    if (search) {
      const q = search.toLowerCase();
      catalog = catalog.filter(
        (m) => m.name.toLowerCase().includes(q) || m.nameAr.includes(q) || m.activeIngredient.toLowerCase().includes(q)
      );
    }
    if (category) catalog = catalog.filter((m) => m.category === category);

    const total = catalog.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: catalog.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getCatalogItem(id) {
    await this.delay(50);
    const catalog = getStored(STORAGE_KEYS.WAREHOUSE_CATALOG);
    return catalog.find((m) => m.id === id) || null;
  }

  async createCatalogItem(data) {
    await this.delay(300);
    const catalog = getStored(STORAGE_KEYS.WAREHOUSE_CATALOG);
    const newItem = {
      id: generateId("m"),
      ...data,
      categoryLabel: data.category ? categories.find((c) => c.id === data.category)?.label : "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.WAREHOUSE_CATALOG, [newItem, ...catalog]);
    return newItem;
  }

  async updateCatalogItem(id, data) {
    await this.delay(200);
    const catalog = getStored(STORAGE_KEYS.WAREHOUSE_CATALOG);
    const index = catalog.findIndex((m) => m.id === id);
    if (index === -1) throw new Error("الدواء غير موجود");

    catalog[index] = { ...catalog[index], ...data, categoryLabel: data.category ? categories.find((c) => c.id === data.category)?.label : catalog[index].categoryLabel, updatedAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.WAREHOUSE_CATALOG, catalog);
    return catalog[index];
  }

  async deleteCatalogItem(id) {
    await this.delay(200);
    const catalog = getStored(STORAGE_KEYS.WAREHOUSE_CATALOG);
    setStored(STORAGE_KEYS.WAREHOUSE_CATALOG, catalog.filter((m) => m.id !== id));
  }

  async getCategories() {
    await this.delay(50);
    return categories;
  }

  // ============================================================================
  // Inventory
  // ============================================================================

  async getInventory(filters = {}) {
    await this.delay(150);
    const { search, stockStatus, page = 1, limit = 20 } = filters;
    let items = getStored(STORAGE_KEYS.WAREHOUSE_INVENTORY);

    items = items.map((item) => ({
      ...item,
      medicine: getMedicine(item.medicineId),
    }));

    if (search) {
      const q = search.toLowerCase();
      items = items.filter((item) => item.medicine?.name.toLowerCase().includes(q) || item.medicine?.nameAr.includes(q));
    }

    if (stockStatus && stockStatus !== "all") {
      switch (stockStatus) {
        case "in_stock":
          items = items.filter((item) => item.availableQuantity > 20);
          break;
        case "low_stock":
          items = items.filter((item) => item.availableQuantity > 0 && item.availableQuantity <= 20);
          break;
        case "out_of_stock":
          items = items.filter((item) => item.availableQuantity === 0);
          break;
        case "expiring":
          items = items.filter((item) => item.isExpiringSoon);
          break;
        case "damaged":
          items = items.filter((item) => item.damagedQuantity > 0);
          break;
      }
    }

    const total = items.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: items.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getInventoryItem(id) {
    await this.delay(50);
    const inventory = getStored(STORAGE_KEYS.WAREHOUSE_INVENTORY);
    const item = inventory.find((i) => i.id === id);
    if (!item) return null;
    return { ...item, medicine: getMedicine(item.medicineId) };
  }

  async adjustInventory(adjustment) {
    await this.delay(200);
    const { inventoryItemId, delta, reason, referenceId, referenceType } = adjustment;
    const inventory = getStored(STORAGE_KEYS.WAREHOUSE_INVENTORY);
    const index = inventory.findIndex((i) => i.id === inventoryItemId);
    if (index === -1) throw new Error("عنصر المخزون غير موجود");

    const item = inventory[index];
    const previousQuantity = item.quantity;
    const newQuantity = Math.max(0, item.quantity + delta);
    const newAvailable = Math.max(0, item.availableQuantity + delta);

    // Record stock movement
    const movement = createMockStockMovement(inventoryItemId, delta > 0 ? "in" : "out", Math.abs(delta), previousQuantity, newQuantity, reason, referenceId, referenceType, "warehouse-demo-1");
    const movements = getStored(STORAGE_KEYS.WAREHOUSE_STOCK_MOVEMENTS);
    setStored(STORAGE_KEYS.WAREHOUSE_STOCK_MOVEMENTS, [movement, ...movements]);

    inventory[index] = {
      ...item,
      quantity: newQuantity,
      availableQuantity: newAvailable,
      isLowStock: newAvailable < (item.minStockLevel || 20),
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.WAREHOUSE_INVENTORY, inventory);

    // Check for low stock notification
    if (newAvailable > 0 && newAvailable < (item.minStockLevel || 20)) {
      const notification = createMockNotification("warehouse-demo-1", "low_stock", "مخزون منخفض", `الدواء ${getMedicine(item.medicineId)?.nameAr} وصل للحد الأدنى`, inventoryItemId, "inventory");
      const notifications = getStored(STORAGE_KEYS.WAREHOUSE_NOTIFICATIONS);
      setStored(STORAGE_KEYS.WAREHOUSE_NOTIFICATIONS, [notification, ...notifications]);
    }

    return inventory[index];
  }

  async recordStockMovement(movement) {
    await this.delay(100);
    const movements = getStored(STORAGE_KEYS.WAREHOUSE_STOCK_MOVEMENTS);
    const newMovement = { ...movement, id: generateId("mov"), createdAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.WAREHOUSE_STOCK_MOVEMENTS, [newMovement, ...movements]);
    return newMovement;
  }

  async getStockMovements(filters = {}) {
    await this.delay(100);
    const { inventoryItemId, type, dateFrom, dateTo, page = 1, limit = 20 } = filters;
    let movements = getStored(STORAGE_KEYS.WAREHOUSE_STOCK_MOVEMENTS);

    if (inventoryItemId) movements = movements.filter((m) => m.inventoryItemId === inventoryItemId);
    if (type) movements = movements.filter((m) => m.type === type);
    if (dateFrom) movements = movements.filter((m) => new Date(m.createdAt) >= new Date(dateFrom));
    if (dateTo) movements = movements.filter((m) => new Date(m.createdAt) <= new Date(dateTo));

    movements.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = movements.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: movements.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getBatches(filters = {}) {
    await this.delay(100);
    const { medicineId, expiringSoon } = filters;
    let batches = getStored(STORAGE_KEYS.WAREHOUSE_BATCHES);

    if (medicineId) batches = batches.filter((b) => b.medicineId === medicineId);
    if (expiringSoon) batches = batches.filter((b) => new Date(b.expiryDate) < new Date(Date.now() + 30 * 86400000));

    return batches.map((b) => ({ ...b, medicine: getMedicine(b.medicineId) }));
  }

  // ============================================================================
  // Pricing
  // ============================================================================

  async getPricing(filters = {}) {
    await this.delay(100);
    const { medicineId, page = 1, limit = 20 } = filters;
    let pricing = getStored(STORAGE_KEYS.WAREHOUSE_PRICING);

    if (medicineId) pricing = pricing.filter((p) => p.medicineId === medicineId);

    pricing = pricing.map((p) => ({ ...p, medicine: getMedicine(p.medicineId) }));

    const total = pricing.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: pricing.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async updatePricing(id, data) {
    await this.delay(200);
    const pricing = getStored(STORAGE_KEYS.WAREHOUSE_PRICING);
    const index = pricing.findIndex((p) => p.id === id);
    if (index === -1) throw new Error("سعر غير موجود");

    const previousPrice = pricing[index].sellPrice;
    const newPrice = data.sellPrice ?? pricing[index].sellPrice;
    const margin = ((newPrice - pricing[index].costPrice) / pricing[index].costPrice) * 100;

    // Record price history
    const history = {
      id: generateId("price-hist"),
      medicineId: pricing[index].medicineId,
      warehouseId: pricing[index].warehouseId,
      costPrice: pricing[index].costPrice,
      sellPrice: newPrice,
      previousSellPrice: previousPrice,
      margin: Math.round(margin),
      effectiveFrom: new Date().toISOString().split("T")[0],
      effectiveTo: null,
      changedBy: "warehouse-demo-1",
      changeReason: data.changeReason || "تحديث السعر",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    // In real app, this would go to a price history table

    pricing[index] = { ...pricing[index], ...data, sellPrice: newPrice, margin: Math.round(margin), updatedAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.WAREHOUSE_PRICING, pricing);
    return pricing[index];
  }

  async getPriceHistory(medicineId) {
    await this.delay(100);
    // In real app, this would query a price history table
    const pricing = getStored(STORAGE_KEYS.WAREHOUSE_PRICING);
    return pricing.filter((p) => p.medicineId === medicineId).map((p) => ({
      date: p.effectiveFrom,
      costPrice: p.costPrice,
      sellPrice: p.sellPrice,
      margin: p.margin,
      changedBy: p.changedBy,
      reason: p.changeReason,
    }));
  }

  // ============================================================================
  // Offers
  // ============================================================================

  async getOffers(filters = {}) {
    await this.delay(100);
    const { status, medicineId, page = 1, limit = 20 } = filters;
    let offersList = getStored(STORAGE_KEYS.WAREHOUSE_OFFERS);

    if (medicineId) offersList = offersList.filter((o) => o.medicineId === medicineId);
    if (status === "active") offersList = offersList.filter((o) => o.isActive && new Date(o.validTo) >= new Date());
    else if (status === "scheduled") offersList = offersList.filter((o) => o.isActive && new Date(o.validFrom) > new Date());
    else if (status === "expired") offersList = offersList.filter((o) => !o.isActive || new Date(o.validTo) < new Date());

    offersList = offersList.map((o) => ({ ...o, medicine: getMedicine(o.medicineId) }));

    const total = offersList.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: offersList.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getOffer(id) {
    await this.delay(50);
    const offersList = getStored(STORAGE_KEYS.WAREHOUSE_OFFERS);
    return offersList.find((o) => o.id === id) || null;
  }

  async createOffer(data) {
    await this.delay(300);
    const offersList = getStored(STORAGE_KEYS.WAREHOUSE_OFFERS);
    const newOffer = {
      id: generateId("woffer"),
      ...data,
      usageCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.WAREHOUSE_OFFERS, [newOffer, ...offersList]);
    return newOffer;
  }

  async updateOffer(id, data) {
    await this.delay(200);
    const offersList = getStored(STORAGE_KEYS.WAREHOUSE_OFFERS);
    const index = offersList.findIndex((o) => o.id === id);
    if (index === -1) throw new Error("العرض غير موجود");

    offersList[index] = { ...offersList[index], ...data, updatedAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.WAREHOUSE_OFFERS, offersList);
    return offersList[index];
  }

  async deactivateOffer(id) {
    await this.delay(100);
    const offersList = getStored(STORAGE_KEYS.WAREHOUSE_OFFERS);
    const index = offersList.findIndex((o) => o.id === id);
    if (index === -1) throw new Error("العرض غير موجود");

    offersList[index] = { ...offersList[index], isActive: false, updatedAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.WAREHOUSE_OFFERS, offersList);
  }

  // ============================================================================
  // Orders (Incoming from Pharmacies)
  // ============================================================================

  async getIncomingOrders(filters = {}) {
    await this.delay(100);
    const { status, pharmacyId, page = 1, limit = 20 } = filters;
    let orders = getStored(STORAGE_KEYS.WAREHOUSE_ORDERS);

    if (status) orders = orders.filter((o) => o.status === status);
    if (pharmacyId) orders = orders.filter((o) => o.pharmacyId === pharmacyId);

    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = orders.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: orders.slice(start, start + limit).map(this.enrichOrder), meta: { page, limit, total, totalPages } };
  }

  async getOrderDetails(id) {
    await this.delay(50);
    const orders = getStored(STORAGE_KEYS.WAREHOUSE_ORDERS);
    const order = orders.find((o) => o.id === id || o.orderNumber === id);
    if (!order) return null;
    return this.enrichOrder(order);
  }

  async updateOrderStatus(id, status, note) {
    await this.delay(300);
    const orders = getStored(STORAGE_KEYS.WAREHOUSE_ORDERS);
    const index = orders.findIndex((o) => o.id === id);
    if (index === -1) throw new Error("الطلب غير موجود");

    const order = orders[index];
    const validTransitions = {
      submitted: ["under_review", "accepted", "rejected"],
      under_review: ["accepted", "rejected"],
      accepted: ["preparing", "rejected"],
      preparing: ["ready_to_ship", "rejected"],
      ready_to_ship: ["shipped", "cancelled"],
      shipped: ["delivered", "delayed"],
      delivered: [],
      rejected: [],
      cancelled: [],
    };

    if (!validTransitions[order.status]?.includes(status)) {
      throw new Error(`لا يمكن تغيير الحالة من ${order.status} إلى ${status}`);
    }

    // If accepting, reserve stock
    if (status === "accepted") {
      const inventory = getStored(STORAGE_KEYS.WAREHOUSE_INVENTORY);
      for (const item of order.items) {
        const invIndex = inventory.findIndex((i) => i.medicineId === item.medicineId && i.availableQuantity >= item.quantity);
        if (invIndex === -1) throw new Error(`مخزون غير كافي لـ ${getMedicine(item.medicineId)?.nameAr}`);
        inventory[invIndex].availableQuantity -= item.quantity;
        inventory[invIndex].reservedQuantity += item.quantity;
        inventory[invIndex].updatedAt = new Date().toISOString();
      }
      setStored(STORAGE_KEYS.WAREHOUSE_INVENTORY, inventory);
    }

    // If rejecting, release any reserved stock (if was accepted before)
    if (status === "rejected" && order.status === "accepted") {
      const inventory = getStored(STORAGE_KEYS.WAREHOUSE_INVENTORY);
      for (const item of order.items) {
        const invIndex = inventory.findIndex((i) => i.medicineId === item.medicineId);
        if (invIndex >= 0) {
          inventory[invIndex].availableQuantity += item.quantity;
          inventory[invIndex].reservedQuantity = Math.max(0, inventory[invIndex].reservedQuantity - item.quantity);
          inventory[invIndex].updatedAt = new Date().toISOString();
        }
      }
      setStored(STORAGE_KEYS.WAREHOUSE_INVENTORY, inventory);
    }

    // If preparing, move from reserved to staging
    if (status === "preparing" && order.status === "accepted") {
      const inventory = getStored(STORAGE_KEYS.WAREHOUSE_INVENTORY);
      for (const item of order.items) {
        const invIndex = inventory.findIndex((i) => i.medicineId === item.medicineId);
        if (invIndex >= 0) {
          inventory[invIndex].reservedQuantity -= item.quantity;
          // In real app, we'd track staging quantity
          inventory[invIndex].updatedAt = new Date().toISOString();
        }
      }
      setStored(STORAGE_KEYS.WAREHOUSE_INVENTORY, inventory);
    }

    orders[index] = {
      ...order,
      status,
      statusHistory: [...order.statusHistory, { status, at: new Date().toISOString(), note: note || this.getStatusNote(status), by: "warehouse" }],
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.WAREHOUSE_ORDERS, orders);

    // Add notification
    const notification = createMockNotification(
      "pharmacy-demo-1",
      status === "accepted" ? "po_accepted" : status === "rejected" ? "po_rejected" : "status_update",
      `تحديث الطلب ${order.orderNumber}`,
      `الحالة الآن: ${this.getStatusLabel(status)}`,
      order.id,
      "order"
    );
    // In real app, send to pharmacy

    return orders[index];
  }

  async prepareOrder(id, items) {
    await this.delay(300);
    const orders = getStored(STORAGE_KEYS.WAREHOUSE_ORDERS);
    const index = orders.findIndex((o) => o.id === id);
    if (index === -1) throw new Error("الطلب غير موجود");

    const order = orders[index];
    if (order.status !== "accepted") throw new Error("الطلب يجب أن يكون مقبولاً أولاً");

    // Validate batches and quantities
    for (const item of items) {
      if (item.quantity > order.items.find((oi) => oi.medicineId === item.medicineId)?.quantity) {
        throw new Error("الكمية تتجاوز المطلوبة");
      }
    }

    orders[index] = {
      ...order,
      status: "preparing",
      preparedItems: items,
      statusHistory: [...order.statusHistory, { status: "preparing", at: new Date().toISOString(), note: "جاري التجهيز", by: "warehouse" }],
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.WAREHOUSE_ORDERS, orders);

    return orders[index];
  }

  // ============================================================================
  // Shipments
  // ============================================================================

  async createShipment(data) {
    await this.delay(300);
    const { orderId, carrier, trackingNumber, estimatedDelivery, items } = data;
    const orders = getStored(STORAGE_KEYS.WAREHOUSE_ORDERS);
    const order = orders.find((o) => o.id === orderId);
    if (!order) throw new Error("الطلب غير موجود");
    if (order.status !== "ready_to_ship") throw new Error("الطلب يجب أن يكون جاهزاً للشحن");

    const shipment = {
      id: generateShipmentNumber(),
      shipmentNumber: generateShipmentNumber(),
      orderId,
      pharmacyId: order.pharmacyId,
      warehouseId: order.warehouseId,
      items: items.map((item) => ({ id: generateId("ship-item"), ...item })),
      status: "preparing",
      statusHistory: [{ status: "preparing", at: new Date().toISOString(), note: "جاري التجهيز", by: "warehouse" }],
      carrier,
      trackingNumber,
      estimatedDelivery,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const shipments = getStored(STORAGE_KEYS.WAREHOUSE_SHIPMENTS);
    setStored(STORAGE_KEYS.WAREHOUSE_SHIPMENTS, [shipment, ...shipments]);

    // Update order status
    const orderIndex = orders.findIndex((o) => o.id === orderId);
    if (orderIndex >= 0) {
      orders[orderIndex] = { ...orders[orderIndex], status: "shipped", updatedAt: new Date().toISOString() };
      setStored(STORAGE_KEYS.WAREHOUSE_ORDERS, orders);
    }

    // Add notification
    const notification = createMockNotification("pharmacy-demo-1", "shipment_created", "تم إنشاء شحنة", `الطلب ${order.orderNumber} تم شحنه`, shipment.id, "shipment");

    return shipment;
  }

  async getShipments(filters = {}) {
    await this.delay(100);
    const { status, pharmacyId, page = 1, limit = 20 } = filters;
    let shipments = getStored(STORAGE_KEYS.WAREHOUSE_SHIPMENTS);

    if (status) shipments = shipments.filter((s) => s.status === status);
    if (pharmacyId) shipments = shipments.filter((s) => s.pharmacyId === pharmacyId);

    shipments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = shipments.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: shipments.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getShipmentDetails(id) {
    await this.delay(50);
    const shipments = getStored(STORAGE_KEYS.WAREHOUSE_SHIPMENTS);
    return shipments.find((s) => s.id === id || s.shipmentNumber === id) || null;
  }

  async updateShipmentStatus(id, status) {
    await this.delay(200);
    const shipments = getStored(STORAGE_KEYS.WAREHOUSE_SHIPMENTS);
    const index = shipments.findIndex((s) => s.id === id);
    if (index === -1) throw new Error("الشحنة غير موجودة");

    const validTransitions = {
      preparing: ["ready", "cancelled"],
      ready: ["shipped", "cancelled"],
      shipped: ["delivered", "delayed", "cancelled"],
      delivered: [],
      delayed: ["shipped", "cancelled"],
      cancelled: [],
    };

    if (!validTransitions[shipments[index].status]?.includes(status)) {
      throw new Error(`لا يمكن تغيير حالة الشحنة من ${shipments[index].status} إلى ${status}`);
    }

    shipments[index] = {
      ...shipments[index],
      status,
      statusHistory: [...shipments[index].statusHistory, { status, at: new Date().toISOString(), note: this.getShipmentStatusNote(status), by: "warehouse" }],
      updatedAt: new Date().toISOString(),
    };

    if (status === "shipped") shipments[index].shippedAt = new Date().toISOString();
    if (status === "delivered") shipments[index].deliveredAt = new Date().toISOString();

    setStored(STORAGE_KEYS.WAREHOUSE_SHIPMENTS, shipments);
    return shipments[index];
  }

  // ============================================================================
  // Returns
  // ============================================================================

  async getReturns(filters = {}) {
    await this.delay(100);
    const { status, pharmacyId, page = 1, limit = 20 } = filters;
    let returns = getStored(STORAGE_KEYS.WAREHOUSE_RETURNS);

    if (status) returns = returns.filter((r) => r.status === status);
    if (pharmacyId) returns = returns.filter((r) => r.pharmacyId === pharmacyId);

    returns.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = returns.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: returns.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getReturnDetails(id) {
    await this.delay(50);
    const returns = getStored(STORAGE_KEYS.WAREHOUSE_RETURNS);
    const ret = returns.find((r) => r.id === id || r.returnNumber === id);
    if (!ret) return null;
    return {
      ...ret,
      pharmacy: getPharmacy(ret.pharmacyId),
      items: ret.items.map((item) => ({ ...item, medicine: getMedicine(item.medicineId) })),
    };
  }

  async reviewReturn(id, decision, note) {
    await this.delay(300);
    const returns = getStored(STORAGE_KEYS.WAREHOUSE_RETURNS);
    const index = returns.findIndex((r) => r.id === id);
    if (index === -1) throw new Error("طلب الإرجاع غير موجود");

    const ret = returns[index];
    if (ret.status !== "requested") throw new Error("لا يمكن مراجعة هذا الإرجاع");

    const newStatus = decision === "approve" ? "approved" : "rejected";
    returns[index] = {
      ...ret,
      status: newStatus,
      reviewedBy: "warehouse-demo-1",
      reviewedAt: new Date().toISOString(),
      statusHistory: [...ret.statusHistory, { status: newStatus, at: new Date().toISOString(), note: note || this.getReturnStatusNote(newStatus), by: "warehouse" }],
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.WAREHOUSE_RETURNS, returns);

    return returns[index];
  }

  async receiveReturn(id, inspectionResult, notes, items) {
    await this.delay(300);
    const returns = getStored(STORAGE_KEYS.WAREHOUSE_RETURNS);
    const index = returns.findIndex((r) => r.id === id);
    if (index === -1) throw new Error("طلب الإرجاع غير موجود");

    const ret = returns[index];
    if (ret.status !== "approved") throw new Error("يجب قبول الإرجاع أولاً");

    returns[index] = {
      ...ret,
      status: "received",
      inspectionResult,
      inspectionNotes: notes,
      inspectedBy: "warehouse-demo-1",
      inspectedAt: new Date().toISOString(),
      statusHistory: [...ret.statusHistory, { status: "received", at: new Date().toISOString(), note: "تم استلام المرتجع", by: "warehouse" }],
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.WAREHOUSE_RETURNS, returns);

    // If passed inspection, restock
    if (inspectionResult === "pass" || inspectionResult === "partial") {
      const inventory = getStored(STORAGE_KEYS.WAREHOUSE_INVENTORY);
      for (const item of items || ret.items) {
        const acceptedQty = item.acceptedQuantity || (inspectionResult === "pass" ? item.returnQuantity : 0);
        if (acceptedQty > 0) {
          const invIndex = inventory.findIndex((i) => i.medicineId === item.medicineId && i.batchNumber === item.batchNumber);
          if (invIndex >= 0) {
            inventory[invIndex].availableQuantity += acceptedQty;
            inventory[invIndex].quantity += acceptedQty;
            inventory[invIndex].updatedAt = new Date().toISOString();
          }
        }
      }
      setStored(STORAGE_KEYS.WAREHOUSE_INVENTORY, inventory);

      // Update return status to restocked
      returns[index] = {
        ...returns[index],
        status: "restocked",
        statusHistory: [...returns[index].statusHistory, { status: "restocked", at: new Date().toISOString(), note: "تم إرجاع الأصصال للمخزون", by: "warehouse" }],
        updatedAt: new Date().toISOString(),
      };
      setStored(STORAGE_KEYS.WAREHOUSE_RETURNS, returns);
    }

    return returns[index];
  }

  // ============================================================================
  // Customers (Pharmacies)
  // ============================================================================

  async getCustomers(filters = {}) {
    await this.delay(100);
    const { search, segment, page = 1, limit = 20 } = filters;
    let customers = getStored(STORAGE_KEYS.WAREHOUSE_CUSTOMERS);

    if (search) {
      const q = search.toLowerCase();
      customers = customers.filter((c) => c.pharmacy?.nameAr.includes(q) || c.pharmacy?.area.toLowerCase().includes(q));
    }
    if (segment) customers = customers.filter((c) => c.segment === segment);

    const total = customers.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: customers.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getCustomerDetails(id) {
    await this.delay(50);
    const customers = getStored(STORAGE_KEYS.WAREHOUSE_CUSTOMERS);
    const customer = customers.find((c) => c.pharmacyId === id);
    if (!customer) return null;

    // Add order history
    const orders = getStored(STORAGE_KEYS.WAREHOUSE_ORDERS).filter((o) => o.pharmacyId === id);
    return { ...customer, orderHistory: orders.map(this.enrichOrder) };
  }

  async updateCustomer(id, data) {
    await this.delay(200);
    const customers = getStored(STORAGE_KEYS.WAREHOUSE_CUSTOMERS);
    const index = customers.findIndex((c) => c.pharmacyId === id);
    if (index === -1) throw new Error("العميل غير موجود");

    customers[index] = { ...customers[index], ...data, updatedAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.WAREHOUSE_CUSTOMERS, customers);
    return customers[index];
  }

  // ============================================================================
  // Reports
  // ============================================================================

  async getReports(type, params = {}) {
    await this.delay(300);
    const inventory = getStored(STORAGE_KEYS.WAREHOUSE_INVENTORY);
    const orders = getStored(STORAGE_KEYS.WAREHOUSE_ORDERS);
    const catalog = getStored(STORAGE_KEYS.WAREHOUSE_CATALOG);
    const customers = getStored(STORAGE_KEYS.WAREHOUSE_CUSTOMERS);

    switch (type) {
      case "sales": {
        const deliveredOrders = orders.filter((o) => o.status === "delivered");
        const totalRevenue = deliveredOrders.reduce((sum, o) => sum + o.total, 0);
        const monthly = {};
        deliveredOrders.forEach((o) => {
          const month = o.createdAt.slice(0, 7);
          if (!monthly[month]) monthly[month] = { orders: 0, revenue: 0 };
          monthly[month].orders++;
          monthly[month].revenue += o.total;
        });
        return {
          type,
          generatedAt: new Date().toISOString(),
          params,
          summary: { totalRevenue, totalOrders: deliveredOrders.length, avgOrderValue: totalRevenue / deliveredOrders.length || 0 },
          rows: Object.entries(monthly).map(([month, data]) => ({ month, ...data })),
        };
      }
      case "inventory": {
        const totalValue = inventory.reduce((sum, item) => sum + item.availableQuantity * item.sellPrice, 0);
        const turnover = orders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0) / inventory.length;
        return {
          type,
          generatedAt: new Date().toISOString(),
          params,
          summary: { totalValue, avgTurnover: turnover, lowStockCount: inventory.filter((i) => i.isLowStock).length },
          rows: inventory.map((item) => ({
            medicine: getMedicine(item.medicineId)?.nameAr,
            available: item.availableQuantity,
            value: item.availableQuantity * item.sellPrice,
            turnover: item.availableQuantity > 0 ? (item.quantity / item.availableQuantity).toFixed(2) : 0,
          })),
        };
      }
      case "profitability": {
        const deliveredOrders = orders.filter((o) => o.status === "delivered");
        const byMedicine = {};
        deliveredOrders.forEach((o) => {
          o.items.forEach((item) => {
            if (!byMedicine[item.medicineId]) byMedicine[item.medicineId] = { revenue: 0, cost: 0, quantity: 0 };
            byMedicine[item.medicineId].revenue += item.lineTotal;
            const inv = inventory.find((i) => i.medicineId === item.medicineId);
            if (inv) byMedicine[item.medicineId].cost += inv.costPrice * item.quantity;
            byMedicine[item.medicineId].quantity += item.quantity;
          });
        });
        return {
          type,
          generatedAt: new Date().toISOString(),
          params,
          summary: { totalProfit: Object.values(byMedicine).reduce((s, m) => s + m.revenue - m.cost, 0) },
          rows: Object.entries(byMedicine).map(([medicineId, data]) => ({
            medicine: getMedicine(medicineId)?.nameAr,
            revenue: data.revenue,
            cost: data.cost,
            profit: data.revenue - data.cost,
            margin: data.revenue > 0 ? ((data.revenue - data.cost) / data.revenue * 100).toFixed(1) : 0,
          })),
        };
      }
      case "expiry": {
        const expiring = inventory.filter((i) => i.isExpiringSoon);
        return {
          type,
          generatedAt: new Date().toISOString(),
          params,
          summary: { count: expiring.length },
          rows: expiring.map((item) => ({
            medicine: getMedicine(item.medicineId)?.nameAr,
            available: item.availableQuantity,
            expiry: item.expiryDate,
            daysLeft: item.daysToExpiry,
            batch: item.batchNumber,
          })),
        };
      }
      case "returns": {
        const returns = getStored(STORAGE_KEYS.WAREHOUSE_RETURNS);
        const totalReturns = returns.length;
        const approvedReturns = returns.filter((r) => r.status === "restocked").length;
        return {
          type,
          generatedAt: new Date().toISOString(),
          params,
          summary: { totalReturns, approvalRate: totalReturns > 0 ? (approvedReturns / totalReturns * 100).toFixed(1) : 0 },
          rows: returns.map((r) => ({
            returnNumber: r.returnNumber,
            pharmacy: getPharmacy(r.pharmacyId)?.nameAr,
            status: r.status,
            items: r.items.length,
            createdAt: r.createdAt,
          })),
        };
      }
      default:
        return { type, generatedAt: new Date().toISOString(), params, summary: {}, rows: [] };
    }
  }

  // ============================================================================
  // Profile & Settings
  // ============================================================================

  async getProfile() {
    await this.delay(50);
    return getStored(STORAGE_KEYS.WAREHOUSE_PROFILE);
  }

  async updateProfile(data) {
    await this.delay(200);
    const profile = getStored(STORAGE_KEYS.WAREHOUSE_PROFILE);
    const updated = { ...profile, ...data, updatedAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.WAREHOUSE_PROFILE, updated);
    return updated;
  }

  async getSettings() {
    await this.delay(50);
    return getStored(STORAGE_KEYS.WAREHOUSE_SETTINGS);
  }

  async updateSettings(data) {
    await this.delay(200);
    const settings = getStored(STORAGE_KEYS.WAREHOUSE_SETTINGS);
    const updated = { ...settings, ...data, updatedAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.WAREHOUSE_SETTINGS, updated);
    return updated;
  }

  // ============================================================================
  // Demo Reset
  // ============================================================================

  async resetDemo() {
    await this.delay(500);
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    initializeDemoData();
    if (typeof window !== "undefined") window.location.reload();
  }

  // ============================================================================
  // Helpers
  // ============================================================================

  enrichOrder(order) {
    return {
      ...order,
      pharmacy: getPharmacy(order.pharmacyId),
      items: order.items.map((item) => ({ ...item, medicine: getMedicine(item.medicineId) })),
    };
  }

  getStatusLabel(status) {
    const labels = {
      submitted: "مرسل",
      under_review: "قيد المراجعة",
      accepted: "مقبول",
      preparing: "جاري التجهيز",
      ready_to_ship: "جاهز للشحن",
      shipped: "تم الشحن",
      delivered: "تم التسليم",
      rejected: "مرفوض",
      cancelled: "ملغي",
    };
    return labels[status] || status;
  }

  getStatusNote(status) {
    const notes = {
      submitted: "تم استلام الطلب",
      under_review: "قيد المراجعة",
      accepted: "تم قبول الطلب",
      preparing: "جاري التجهيز",
      ready_to_ship: "جاهز للشحن",
      shipped: "تم الشحن",
      delivered: "تم التسليم",
      rejected: "تم رفض الطلب",
      cancelled: "تم إلغاء الطلب",
    };
    return notes[status] || "";
  }

  getShipmentStatusNote(status) {
    const notes = {
      preparing: "جاري التجهيز",
      ready: "جاهز للشحن",
      shipped: "تم الشحن",
      delivered: "تم التسليم",
      delayed: "متأخر",
      cancelled: "ملغي",
    };
    return notes[status] || "";
  }

  getReturnStatusNote(status) {
    const notes = {
      requested: "طلب إرجاع",
      under_review: "قيد المراجعة",
      approved: "تم قبول الإرجاع",
      rejected: "تم رفض الإرجاع",
      received: "تم استلام المرتجع",
      inspected: "تم الفحص",
      restocked: "أعيد للمخزون",
      damaged: "تالف",
    };
    return notes[status] || "";
  }

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const mockWarehouseService = new MockWarehouseService();