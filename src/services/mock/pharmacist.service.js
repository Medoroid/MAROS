"use client";

import {
  medicines,
  pharmacies,
  warehouses,
  offers,
  pharmacyOffers,
  pharmacyInventory,
  warehouseInventory,
  priceRecords,
  demoPharmacistProfile,
  getMedicine,
  getPharmacy,
  getWarehouse,
  getOffer,
  getOffersForMedicine,
  searchMedicines,
} from "@/data/mock";
import { createMockNotification, createMockStockMovement, generateOrderNumber, generateShipmentNumber, generateReturnNumber } from "@/data/mock";

/**
 * Mock Pharmacist Service Implementation
 * Full B2B workflow: inventory management, marketplace, purchase orders, shipments, returns
 */

const STORAGE_KEYS = {
  PHARMACIST_SESSION: "maros-pharmacist-session-v1",
  PHARMACIST_INVENTORY: "maros-pharmacist-inventory-v1",
  PHARMACIST_ORDERS: "maros-pharmacist-orders-v1",
  PHARMACIST_CART: "maros-pharmacist-cart-v1",
  PHARMACIST_NOTIFICATIONS: "maros-pharmacist-notifications-v1",
  PHARMACIST_RECENT_SEARCHES: "maros-pharmacist-recent-searches-v1",
  PHARMACIST_PROFILE: "maros-pharmacist-profile-v1",
  PHARMACIST_STOCK_MOVEMENTS: "maros-pharmacist-stock-movements-v1",
  PHARMACIST_RETURNS: "maros-pharmacist-returns-v1",
  PHARMACIST_SHIPMENTS: "maros-pharmacist-shipments-v1",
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

function calculateTotals(items) {
  const lines = items.map(({ offer, quantity }) => {
    const effectivePrice = calculateEffectivePrice(offer.price, offer.discountPercentage, offer.discountFlat);
    const lineTotal = effectivePrice * quantity;
    const discount = (offer.price - effectivePrice) * quantity;
    return { offer, quantity, unitPrice: offer.price, effectivePrice, discount, lineTotal };
  });
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal + l.discount, 0);
  const discountTotal = lines.reduce((sum, l) => sum + l.discount, 0);
  const total = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  return { lines, subtotal, discountTotal, total };
}

// Initialize demo data
function initializeDemoData() {
  if (!getStored(STORAGE_KEYS.PHARMACIST_INVENTORY)) {
    setStored(STORAGE_KEYS.PHARMACIST_INVENTORY, pharmacyInventory);
  }
  if (!getStored(STORAGE_KEYS.PHARMACIST_ORDERS)) {
    const demoOrders = [
      {
        id: "PO-20261015001",
        orderNumber: "PO-20261015001",
        pharmacyId: "pharmacy-demo-1",
        warehouseId: "w1",
        items: [
          {
            offerId: "offer-w1-m1",
            medicineId: "m1",
            quantity: 50,
            unitPrice: 65,
            discount: 5,
            lineTotal: 3087.5,
          },
          {
            offerId: "offer-w1-m2",
            medicineId: "m2",
            quantity: 30,
            unitPrice: 42,
            discount: 5,
            lineTotal: 1197,
          },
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
        warehouseId: "w2",
        items: [
          {
            offerId: "offer-w2-m11",
            medicineId: "m11",
            quantity: 20,
            unitPrice: 75,
            discount: 10,
            lineTotal: 1350,
          },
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
          {
            offerId: "offer-w1-m35",
            medicineId: "m35",
            quantity: 10,
            unitPrice: 155,
            discount: 5,
            lineTotal: 1472.5,
          },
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
    ];
    setStored(STORAGE_KEYS.PHARMACIST_ORDERS, demoOrders);
  }
  if (!getStored(STORAGE_KEYS.PHARMACIST_CART)) {
    setStored(STORAGE_KEYS.PHARMACIST_CART, { warehouseId: null, items: [] });
  }
  if (!getStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS)) {
    setStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS, []);
  }
  if (!getStored(STORAGE_KEYS.PHARMACIST_RECENT_SEARCHES)) {
    setStored(STORAGE_KEYS.PHARMACIST_RECENT_SEARCHES, ["بنادول", "أوجمنتين", "زيرتك", "كونكور", "جلوكوفاج"]);
  }
  if (!getStored(STORAGE_KEYS.PHARMACIST_PROFILE)) {
    setStored(STORAGE_KEYS.PHARMACIST_PROFILE, demoPharmacistProfile);
  }
  if (!getStored(STORAGE_KEYS.PHARMACIST_STOCK_MOVEMENTS)) {
    setStored(STORAGE_KEYS.PHARMACIST_STOCK_MOVEMENTS, []);
  }
  if (!getStored(STORAGE_KEYS.PHARMACIST_RETURNS)) {
    const demoReturns = [
      {
        id: "RET-20261018001",
        returnNumber: "RET-20261018001",
        originalOrderId: "PO-20261015001",
        pharmacyId: "pharmacy-demo-1",
        warehouseId: "w1",
        items: [
          {
            id: "ret-item-1",
            medicineId: "m1",
            originalQuantity: 50,
            returnQuantity: 5,
            unitPrice: 65,
            lineTotal: 325,
            batchNumber: "PAN2610001",
            expiryDate: "2027-10-01",
          },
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
    setStored(STORAGE_KEYS.PHARMACIST_RETURNS, demoReturns);
  }
  if (!getStored(STORAGE_KEYS.PHARMACIST_SHIPMENTS)) {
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
    setStored(STORAGE_KEYS.PHARMACIST_SHIPMENTS, demoShipments);
  }
}

initializeDemoData();

class MockPharmacistService {
  // ============================================================================
  // Dashboard
  // ============================================================================

  async getDashboard() {
    await this.delay(200);

    const inventory = getStored(STORAGE_KEYS.PHARMACIST_INVENTORY);
    const orders = getStored(STORAGE_KEYS.PHARMACIST_ORDERS);
    const notifications = getStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS);
    const recentSearches = getStored(STORAGE_KEYS.PHARMACIST_RECENT_SEARCHES);

    // Calculate metrics
    const totalMedicines = new Set(inventory.map((i) => i.medicineId)).size;
    const lowStockCount = inventory.filter((i) => i.isLowStock).length;
    const expiringSoonCount = inventory.filter((i) => i.isExpiringSoon).length;

    const recentOrders = [...orders]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 4)
      .map((o) => this.enrichOrder(o));

    const recommendedOffers = offers
      .filter((o) => o.availability === "in_stock" && o.discountPercentage > 0)
      .sort((a, b) => calculateEffectivePrice(a.price, a.discountPercentage, a.discountFlat) - calculateEffectivePrice(b.price, b.discountPercentage, b.discountFlat))
      .slice(0, 3)
      .map(this.enrichOffer);

    const awaitingOrders = orders
      .filter((o) => ["submitted", "under_review"].includes(o.status))
      .slice(0, 3)
      .map((o) => this.enrichOrder(o));

    return {
      metrics: {
        totalOrders: orders.length,
        pendingOrders: orders.filter((o) => o.status === "submitted").length,
        acceptedOrders: orders.filter((o) => o.status === "accepted").length,
        rejectedOrders: orders.filter((o) => o.status === "rejected").length,
        warehouseMedicines: totalMedicines,
        warehouses: warehouses.filter((w) => w.isActive).length,
        lowStockCount,
        expiringSoonCount,
      },
      recentOrders,
      recentSearches,
      recommendedOffers,
      awaitingOrders,
      notifications: notifications.slice(0, 4),
    };
  }

  // ============================================================================
  // Inventory Management
  // ============================================================================

  async getInventory(filters = {}) {
    await this.delay(150);
    const { search, category, stockStatus, page = 1, limit = 20 } = filters;
    let items = getStored(STORAGE_KEYS.PHARMACIST_INVENTORY);

    // Enrich with medicine details
    items = items.map((item) => ({
      ...item,
      medicine: getMedicine(item.medicineId),
    }));

    if (search) {
      const q = search.toLowerCase();
      items = items.filter(
        (item) =>
          item.medicine?.name.toLowerCase().includes(q) ||
          item.medicine?.nameAr.includes(q) ||
          item.medicine?.activeIngredient.toLowerCase().includes(q)
      );
    }

    if (category) {
      items = items.filter((item) => item.medicine?.category === category);
    }

    if (stockStatus && stockStatus !== "all") {
      switch (stockStatus) {
        case "in_stock":
          items = items.filter((item) => item.availableQuantity > 10);
          break;
        case "low_stock":
          items = items.filter((item) => item.availableQuantity > 0 && item.availableQuantity <= 10);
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
    const inventory = getStored(STORAGE_KEYS.PHARMACIST_INVENTORY);
    const item = inventory.find((i) => i.id === id);
    if (!item) return null;
    return { ...item, medicine: getMedicine(item.medicineId) };
  }

  async createInventoryItem(data) {
    await this.delay(300);
    const inventory = getStored(STORAGE_KEYS.PHARMACIST_INVENTORY);
    const medicine = getMedicine(data.medicineId);
    if (!medicine) throw new Error("الدواء غير موجود");

    const newItem = {
      id: generateId("inv"),
      ...data,
      availableQuantity: data.quantity - (data.reservedQuantity || 0),
      isLowStock: data.quantity < (data.minStockLevel || 10),
      isExpiringSoon: new Date(data.expiryDate) < new Date(Date.now() + 30 * 86400000),
      daysToExpiry: Math.floor((new Date(data.expiryDate) - new Date()) / 86400000),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.PHARMACIST_INVENTORY, [newItem, ...inventory]);
    return newItem;
  }

  async updateInventoryItem(id, data) {
    await this.delay(200);
    const inventory = getStored(STORAGE_KEYS.PHARMACIST_INVENTORY);
    const index = inventory.findIndex((i) => i.id === id);
    if (index === -1) throw new Error("عنصر المخزون غير موجود");

    const updated = {
      ...inventory[index],
      ...data,
      availableQuantity: (data.quantity ?? inventory[index].quantity) - (data.reservedQuantity ?? inventory[index].reservedQuantity),
      isLowStock: ((data.quantity ?? inventory[index].quantity) - (data.reservedQuantity ?? inventory[index].reservedQuantity)) < (data.minStockLevel ?? inventory[index].minStockLevel),
      isExpiringSoon: data.expiryDate ? new Date(data.expiryDate) < new Date(Date.now() + 30 * 86400000) : inventory[index].isExpiringSoon,
      daysToExpiry: data.expiryDate ? Math.floor((new Date(data.expiryDate) - new Date()) / 86400000) : inventory[index].daysToExpiry,
      updatedAt: new Date().toISOString(),
    };
    inventory[index] = updated;
    setStored(STORAGE_KEYS.PHARMACIST_INVENTORY, inventory);
    return updated;
  }

  async deleteInventoryItem(id) {
    await this.delay(200);
    const inventory = getStored(STORAGE_KEYS.PHARMACIST_INVENTORY);
    const updated = inventory.filter((i) => i.id !== id);
    setStored(STORAGE_KEYS.PHARMACIST_INVENTORY, updated);
  }

  async adjustStock(adjustment) {
    await this.delay(200);
    const { inventoryItemId, delta, reason, referenceId, referenceType } = adjustment;
    const inventory = getStored(STORAGE_KEYS.PHARMACIST_INVENTORY);
    const index = inventory.findIndex((i) => i.id === inventoryItemId);
    if (index === -1) throw new Error("عنصر المخزون غير موجود");

    const item = inventory[index];
    const previousQuantity = item.quantity;
    const newQuantity = Math.max(0, item.quantity + delta);
    const newAvailable = Math.max(0, item.availableQuantity + delta);

    // Record stock movement
    const movement = createMockStockMovement(inventoryItemId, delta > 0 ? "in" : "out", Math.abs(delta), previousQuantity, newQuantity, reason, referenceId, referenceType, "pharmacist-demo-1");
    const movements = getStored(STORAGE_KEYS.PHARMACIST_STOCK_MOVEMENTS);
    setStored(STORAGE_KEYS.PHARMACIST_STOCK_MOVEMENTS, [movement, ...movements]);

    // Update inventory
    inventory[index] = {
      ...item,
      quantity: newQuantity,
      availableQuantity: newAvailable,
      isLowStock: newAvailable < (item.minStockLevel || 10),
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.PHARMACIST_INVENTORY, inventory);

    // Check for low stock notification
    if (newAvailable > 0 && newAvailable < (item.minStockLevel || 10)) {
      const notification = createMockNotification("pharmacist-demo-1", "low_stock", "مخزون منخفض", `الدواء ${getMedicine(item.medicineId)?.nameAr} وصل للحد الأدنى`, inventoryItemId, "inventory");
      const notifications = getStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS);
      setStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS, [notification, ...notifications]);
    }

    return inventory[index];
  }

  async getStockMovements(filters = {}) {
    await this.delay(100);
    const { inventoryItemId, type, dateFrom, dateTo, page = 1, limit = 20 } = filters;
    let movements = getStored(STORAGE_KEYS.PHARMACIST_STOCK_MOVEMENTS);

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

  // ============================================================================
  // Marketplace (Warehouse Search)
  // ============================================================================

  async searchWarehouseMedicines(filters = {}) {
    await this.delay(200);
    const { q, category, form, warehouseId, priceMin, priceMax, availability, requiresPrescription, sort = "name", page = 1, limit = 20 } = filters;

    let results = searchMedicines(q, { category, form, requiresPrescription });

    results = results.map((medicine) => {
      let scoped = getOffersForMedicine(medicine.id);
      if (warehouseId) scoped = scoped.filter((o) => o.warehouseId === warehouseId);
      if (availability) scoped = scoped.filter((o) => o.availability === availability);
      if (priceMin !== undefined) scoped = scoped.filter((o) => calculateEffectivePrice(o.price, o.discountPercentage, o.discountFlat) >= priceMin);
      if (priceMax !== undefined) scoped = scoped.filter((o) => calculateEffectivePrice(o.price, o.discountPercentage, o.discountFlat) <= priceMax);

      const mapped = scoped.map(this.enrichOffer);
      const available = mapped.filter((o) => o.availableQuantity > 0 && o.warehouse?.isActive !== false);

      return {
        ...medicine,
        offers: mapped,
        bestPrice: available.length ? Math.min(...available.map((o) => o.effectivePrice)) : 0,
        bestDiscount: mapped.length ? Math.max(0, ...mapped.map((o) => o.discountPercentage || 0)) : 0,
        maxQuantity: mapped.reduce((max, o) => Math.max(max, o.availableQuantity), 0),
        anyAvailable: available.length > 0,
      };
    });

    if (availability) {
      results = results.filter((m) => m.offers.length > 0);
    }

    const sorters = {
      price: (a, b) => (a.bestPrice || Infinity) - (b.bestPrice || Infinity),
      discount: (a, b) => b.bestDiscount - a.bestDiscount,
      quantity: (a, b) => b.maxQuantity - a.maxQuantity,
      name: (a, b) => a.nameAr.localeCompare(b.nameAr, "ar"),
    };
    results.sort(sorters[sort] || sorters.name);

    const total = results.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: results.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async compareWarehouses(medicineId) {
    await this.delay(150);
    const medicine = getMedicine(medicineId);
    if (!medicine) throw new Error("الدواء غير موجود");

    const offersList = getOffersForMedicine(medicineId).filter((o) => o.isActive && o.warehouse?.isActive);
    const enriched = offersList.map(this.enrichOffer).sort((a, b) => a.effectivePrice - b.effectivePrice);

    return {
      medicine,
      offers: enriched,
      bestPrice: enriched.length ? enriched[0].effectivePrice : 0,
      bestWarehouse: enriched.length ? enriched[0].warehouse : null,
    };
  }

  async getWarehouses(filters = {}) {
    await this.delay(100);
    const { search, area, isActive } = filters;
    return warehouses
      .filter((w) => {
        if (!search) return true;
        const q = search.toLowerCase();
        return w.name.toLowerCase().includes(q) || w.nameAr.includes(q) || w.area.toLowerCase().includes(q);
      })
      .filter((w) => (area ? w.area === area : true))
      .filter((w) => (isActive === undefined ? true : w.isActive === isActive))
      .map((w) => ({
        ...w,
        medicineCount: offers.filter((o) => o.warehouseId === w.id).length,
        availableOffers: offers.filter((o) => o.warehouseId === w.id && o.availability !== "out_of_stock").length,
      }));
  }

  async getWarehouseDetails(id) {
    await this.delay(100);
    const warehouse = getWarehouse(id);
    if (!warehouse) return null;
    const list = getOffersForMedicine("", id).map(this.enrichOffer);
    return { warehouse, offers: list, medicineCount: new Set(list.map((o) => o.medicineId)).size };
  }

  // ============================================================================
  // Cart & Purchase Orders
  // ============================================================================

  async getCart() {
    await this.delay(50);
    const cart = getStored(STORAGE_KEYS.PHARMACIST_CART);
    const rows = cart.items
      .map((item) => {
        const offer = getOffer(item.offerId);
        return offer ? { offer: this.enrichOffer(offer), quantity: item.quantity, line: calculateTotals([{ offer, quantity: item.quantity }]).lines[0] } : null;
      })
      .filter(Boolean);
    const totals = calculateTotals(rows);
    return { warehouseId: cart.warehouseId, rows, ...totals };
  }

  async addToCart(offerId, quantity = 1) {
    await this.delay(100);
    const offer = getOffer(offerId);
    if (!offer) throw new Error("العرض غير موجود");
    if (!offer.isActive) throw new Error("هذا العرض غير متاح");
    if (offer.availability === "out_of_stock") throw new Error("الكمية غير متوفرة");
    if (quantity > offer.availableQuantity) throw new Error(`الكمية المتاحة: ${offer.availableQuantity}`);

    const cart = getStored(STORAGE_KEYS.PHARMACIST_CART);

    // Check warehouse conflict
    const otherWarehouse = cart.items.find((i) => getOffer(i.offerId)?.warehouseId !== offer.warehouseId);
    if (otherWarehouse) throw new Error("السلة مرتبطة بمخزن آخر. أفرغ السلة أولاً.");

    const existing = cart.items.find((i) => i.offerId === offerId);
    const target = (existing?.quantity || 0) + quantity;
    if (target > offer.availableQuantity) throw new Error(`الكمية المتاحة: ${offer.availableQuantity}`);

    cart.warehouseId = offer.warehouseId;
    if (existing) existing.quantity = target;
    else cart.items.push({ offerId, quantity });

    setStored(STORAGE_KEYS.PHARMACIST_CART, cart);
    return this.getCart();
  }

  async updateCartItem(offerId, quantity) {
    await this.delay(100);
    const offer = getOffer(offerId);
    if (!offer) throw new Error("العرض غير موجود");
    if (quantity < 1) return this.removeCartItem(offerId);
    if (quantity > offer.availableQuantity) throw new Error(`الكمية المتاحة: ${offer.availableQuantity}`);

    const cart = getStored(STORAGE_KEYS.PHARMACIST_CART);
    cart.items = cart.items.map((i) => (i.offerId === offerId ? { ...i, quantity } : i));
    if (cart.items.length === 0) cart.warehouseId = null;
    setStored(STORAGE_KEYS.PHARMACIST_CART, cart);
    return this.getCart();
  }

  async removeCartItem(offerId) {
    await this.delay(100);
    const cart = getStored(STORAGE_KEYS.PHARMACIST_CART);
    cart.items = cart.items.filter((i) => i.offerId !== offerId);
    if (cart.items.length === 0) cart.warehouseId = null;
    setStored(STORAGE_KEYS.PHARMACIST_CART, cart);
    return this.getCart();
  }

  async clearCart() {
    await this.delay(100);
    setStored(STORAGE_KEYS.PHARMACIST_CART, { warehouseId: null, items: [] });
    return this.getCart();
  }

  async createPurchaseOrder({ items, notes = "" }) {
    await this.delay(800);

    const cart = getStored(STORAGE_KEYS.PHARMACIST_CART);
    if (!cart.warehouseId) throw new Error("السلة فارغة");

    const rows = items.map((item) => ({ offer: getOffer(item.offerId), quantity: item.quantity }));
    const totals = calculateTotals(rows);

    const order = {
      id: generateOrderNumber("PO"),
      orderNumber: generateOrderNumber("PO"),
      pharmacyId: "pharmacy-demo-1",
      warehouseId: cart.warehouseId,
      items: rows.map(({ offer, quantity }) => {
        const line = calculateTotals([{ offer, quantity }]).lines[0];
        return {
          offerId: offer.id,
          medicineId: offer.medicineId,
          quantity,
          unitPrice: line.unitPrice,
          discount: offer.discountPercentage || 0,
          lineTotal: line.lineTotal,
        };
      }),
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      total: totals.total,
      status: "submitted",
      notes: String(notes).slice(0, 500),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      statusHistory: [{ status: "submitted", at: new Date().toISOString(), note: "تم إرسال الطلب", by: "pharmacist" }],
    };

    const orders = getStored(STORAGE_KEYS.PHARMACIST_ORDERS);
    setStored(STORAGE_KEYS.PHARMACIST_ORDERS, [order, ...orders]);

    // Clear cart
    await this.clearCart();

    // Add notification
    const notification = createMockNotification("pharmacist-demo-1", "purchase_order_new", "تم إنشاء طلب توريد جديد", `الطلب ${order.orderNumber} بانتظار استلام المخزن`, order.id, "order");
    const notifications = getStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS);
    setStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS, [notification, ...notifications]);

    return order;
  }

  async getPurchaseOrders(filters = {}) {
    await this.delay(100);
    const { search, warehouseId, status, page = 1, limit = 20 } = filters;
    let orders = getStored(STORAGE_KEYS.PHARMACIST_ORDERS);

    if (search) {
      const q = search.toLowerCase();
      orders = orders.filter((o) => o.orderNumber.toLowerCase().includes(q));
    }
    if (warehouseId) orders = orders.filter((o) => o.warehouseId === warehouseId);
    if (status) orders = orders.filter((o) => o.status === status);

    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = orders.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: orders.slice(start, start + limit).map(this.enrichOrder), meta: { page, limit, total, totalPages } };
  }

  async getPurchaseOrderDetails(id) {
    await this.delay(50);
    const orders = getStored(STORAGE_KEYS.PHARMACIST_ORDERS);
    const order = orders.find((o) => o.id === id || o.orderNumber === id);
    if (!order) return null;
    return this.enrichOrder(order);
  }

  async cancelPurchaseOrder(id) {
    await this.delay(300);
    const orders = getStored(STORAGE_KEYS.PHARMACIST_ORDERS);
    const index = orders.findIndex((o) => o.id === id);
    if (index === -1) throw new Error("الطلب غير موجود");

    const order = orders[index];
    if (!["draft", "submitted"].includes(order.status)) {
      throw new Error("لا يمكن إلغاء الطلب في هذه المرحلة");
    }

    orders[index] = {
      ...order,
      status: "cancelled",
      statusHistory: [...order.statusHistory, { status: "cancelled", at: new Date().toISOString(), note: "تم الإلغاء من قبل الصيدلي", by: "pharmacist" }],
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.PHARMACIST_ORDERS, orders);
    return orders[index];
  }

  // ============================================================================
  // Shipments
  // ============================================================================

  async getShipments(filters = {}) {
    await this.delay(100);
    const { status, warehouseId, page = 1, limit = 20 } = filters;
    let shipments = getStored(STORAGE_KEYS.PHARMACIST_SHIPMENTS);

    if (status) shipments = shipments.filter((s) => s.status === status);
    if (warehouseId) shipments = shipments.filter((s) => s.warehouseId === warehouseId);

    shipments.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = shipments.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: shipments.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getShipmentDetails(id) {
    await this.delay(50);
    const shipments = getStored(STORAGE_KEYS.PHARMACIST_SHIPMENTS);
    return shipments.find((s) => s.id === id || s.shipmentNumber === id) || null;
  }

  async confirmShipmentReceipt(id) {
    await this.delay(300);
    const shipments = getStored(STORAGE_KEYS.PHARMACIST_SHIPMENTS);
    const index = shipments.findIndex((s) => s.id === id);
    if (index === -1) throw new Error("الشحنة غير موجودة");

    const shipment = shipments[index];
    if (shipment.status !== "shipped") throw new Error("الشحنة ليست في حالة شحن");

    shipments[index] = {
      ...shipment,
      status: "delivered",
      statusHistory: [...shipment.statusHistory, { status: "delivered", at: new Date().toISOString(), note: "تم تأكيد الاستلام", by: "pharmacist" }],
      deliveredAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.PHARMACIST_SHIPMENTS, shipments);

    // Update inventory (add received quantities)
    const inventory = getStored(STORAGE_KEYS.PHARMACIST_INVENTORY);
    for (const item of shipment.items) {
      const invIndex = inventory.findIndex((i) => i.medicineId === item.medicineId && i.batchNumber === item.batchNumber);
      if (invIndex >= 0) {
        inventory[invIndex].quantity += item.quantity;
        inventory[invIndex].availableQuantity += item.quantity;
        inventory[invIndex].updatedAt = new Date().toISOString();
      } else {
        // Create new inventory entry
        inventory.push({
          id: generateId("inv"),
          medicineId: item.medicineId,
          pharmacyId: "pharmacy-demo-1",
          batchNumber: item.batchNumber,
          manufactureDate: new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0],
          expiryDate: item.expiryDate,
          quantity: item.quantity,
          reservedQuantity: 0,
          availableQuantity: item.quantity,
          damagedQuantity: 0,
          minStockLevel: 10,
          costPrice: Math.round(getOffer(`offer-${shipment.warehouseId}-${item.medicineId}`)?.price * 0.8 || 0),
          sellPrice: getOffer(`offer-${shipment.warehouseId}-${item.medicineId}`)?.price || 0,
          location: "استلام جديد",
          isLowStock: item.quantity < 10,
          isExpiringSoon: new Date(item.expiryDate) < new Date(Date.now() + 30 * 86400000),
          daysToExpiry: Math.floor((new Date(item.expiryDate) - new Date()) / 86400000),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
    }
    setStored(STORAGE_KEYS.PHARMACIST_INVENTORY, inventory);

    // Add notification
    const notification = createMockNotification("pharmacist-demo-1", "shipment_delivered", "تم استلام شحنة", `الشحنة ${shipment.shipmentNumber} تم استلامها`, shipment.id, "shipment");
    const notifications = getStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS);
    setStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS, [notification, ...notifications]);

    return shipments[index];
  }

  async reportShipmentIssue(id, issue) {
    await this.delay(200);
    const shipments = getStored(STORAGE_KEYS.PHARMACIST_SHIPMENTS);
    const index = shipments.findIndex((s) => s.id === id);
    if (index === -1) throw new Error("الشحنة غير موجودة");

    shipments[index] = {
      ...shipments[index],
      status: "delayed",
      statusHistory: [...shipments[index].statusHistory, { status: "delayed", at: new Date().toISOString(), note: `مشكلة: ${issue}`, by: "pharmacist" }],
      updatedAt: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.PHARMACIST_SHIPMENTS, shipments);
    return shipments[index];
  }

  // ============================================================================
  // Returns
  // ============================================================================

  async createReturn({ originalOrderId, items, reason, reasonDetails }) {
    await this.delay(500);
    const orders = getStored(STORAGE_KEYS.PHARMACIST_ORDERS);
    const order = orders.find((o) => o.id === originalOrderId);
    if (!order) throw new Error("الطلب الأصلي غير موجود");

    const returnRequest = {
      id: generateReturnNumber(),
      returnNumber: generateReturnNumber(),
      originalOrderId,
      pharmacyId: "pharmacy-demo-1",
      warehouseId: order.warehouseId,
      items: items.map((item) => ({
        id: generateId("ret-item"),
        medicineId: item.medicineId,
        originalQuantity: item.quantity,
        returnQuantity: item.quantity,
        unitPrice: item.unitPrice,
        lineTotal: item.unitPrice * item.quantity,
        batchNumber: item.batchNumber,
        expiryDate: item.expiryDate,
      })),
      reason,
      reasonDetails,
      status: "requested",
      statusHistory: [{ status: "requested", at: new Date().toISOString(), note: "تم طلب الإرجاع", by: "pharmacist" }],
      requestedBy: "pharmacist-demo-1",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const returns = getStored(STORAGE_KEYS.PHARMACIST_RETURNS);
    setStored(STORAGE_KEYS.PHARMACIST_RETURNS, [returnRequest, ...returns]);

    // Add notification to warehouse (simulated)
    const notification = createMockNotification("warehouse-demo-1", "return_requested", "طلب إرجاع جديد", `الصيدلية طلبت إرجاع من الطلب ${order.orderNumber}`, returnRequest.id, "return");
    // In real app, this would go to warehouse notifications

    return returnRequest;
  }

  async getReturns(filters = {}) {
    await this.delay(100);
    const { status, warehouseId, page = 1, limit = 20 } = filters;
    let returns = getStored(STORAGE_KEYS.PHARMACIST_RETURNS);

    if (status) returns = returns.filter((r) => r.status === status);
    if (warehouseId) returns = returns.filter((r) => r.warehouseId === warehouseId);

    returns.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = returns.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: returns.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getReturnDetails(id) {
    await this.delay(50);
    const returns = getStored(STORAGE_KEYS.PHARMACIST_RETURNS);
    const ret = returns.find((r) => r.id === id || r.returnNumber === id);
    if (!ret) return null;
    return {
      ...ret,
      warehouse: getWarehouse(ret.warehouseId),
      items: ret.items.map((item) => ({ ...item, medicine: getMedicine(item.medicineId) })),
    };
  }

  // ============================================================================
  // Suppliers
  // ============================================================================

  async getSuppliers() {
    await this.delay(100);
    const orders = getStored(STORAGE_KEYS.PHARMACIST_ORDERS);
    const warehouseStats = {};

    orders.forEach((order) => {
      if (!warehouseStats[order.warehouseId]) {
        warehouseStats[order.warehouseId] = { totalOrders: 0, totalSpent: 0, lastOrderAt: null, deliveryDays: [] };
      }
      warehouseStats[order.warehouseId].totalOrders++;
      warehouseStats[order.warehouseId].totalSpent += order.total;
      if (!warehouseStats[order.warehouseId].lastOrderAt || new Date(order.createdAt) > new Date(warehouseStats[order.warehouseId].lastOrderAt)) {
        warehouseStats[order.warehouseId].lastOrderAt = order.createdAt;
      }
    });

    return warehouses
      .filter((w) => w.isActive)
      .map((w) => {
        const stats = warehouseStats[w.id] || { totalOrders: 0, totalSpent: 0, lastOrderAt: null, deliveryDays: [] };
        return {
          warehouse: w,
          relationshipStatus: stats.totalOrders > 0 ? "active" : "inactive",
          totalOrders: stats.totalOrders,
          totalSpent: stats.totalSpent,
          lastOrderAt: stats.lastOrderAt,
          avgDeliveryDays: stats.deliveryDays.length ? stats.deliveryDays.reduce((a, b) => a + b, 0) / stats.deliveryDays.length : 3,
          rating: 4.5,
        };
      });
  }

  async getSupplierDetails(warehouseId) {
    await this.delay(50);
    const suppliers = await this.getSuppliers();
    return suppliers.find((s) => s.warehouse.id === warehouseId) || null;
  }

  async updateSupplierRelationship(warehouseId, data) {
    await this.delay(200);
    // In a real app, this would update a relationship table
    return { warehouseId, ...data };
  }

  // ============================================================================
  // Offers
  // ============================================================================

  async getOffers(filters = {}) {
    await this.delay(100);
    const { warehouseId, medicineId, status } = filters;
    let result = offers.filter((o) => o.isActive);

    if (warehouseId) result = result.filter((o) => o.warehouseId === warehouseId);
    if (medicineId) result = result.filter((o) => o.medicineId === medicineId);

    if (status === "active") result = result.filter((o) => o.availability !== "out_of_stock");
    else if (status === "expired") result = result.filter((o) => o.availability === "out_of_stock");

    return result.map(this.enrichOffer);
  }

  // ============================================================================
  // Reports
  // ============================================================================

  async getReports(type, params = {}) {
    await this.delay(300);
    const inventory = getStored(STORAGE_KEYS.PHARMACIST_INVENTORY);
    const orders = getStored(STORAGE_KEYS.PHARMACIST_ORDERS);

    switch (type) {
      case "inventory_value": {
        const totalValue = inventory.reduce((sum, item) => sum + item.availableQuantity * item.sellPrice, 0);
        const costValue = inventory.reduce((sum, item) => sum + item.quantity * item.costPrice, 0);
        const rows = inventory.map((item) => ({
          medicine: getMedicine(item.medicineId)?.nameAr,
          quantity: item.availableQuantity,
          costPrice: item.costPrice,
          sellPrice: item.sellPrice,
          totalCost: item.quantity * item.costPrice,
          totalValue: item.availableQuantity * item.sellPrice,
        }));
        return { type, generatedAt: new Date().toISOString(), params, summary: { totalValue, costValue, potentialProfit: totalValue - costValue }, rows };
      }
      case "low_stock": {
        const rows = inventory.filter((i) => i.isLowStock).map((item) => ({
          medicine: getMedicine(item.medicineId)?.nameAr,
          available: item.availableQuantity,
          minLevel: item.minStockLevel,
          batch: item.batchNumber,
          expiry: item.expiryDate,
        }));
        return { type, generatedAt: new Date().toISOString(), params, summary: { count: rows.length }, rows };
      }
      case "expiring_soon": {
        const rows = inventory.filter((i) => i.isExpiringSoon).map((item) => ({
          medicine: getMedicine(item.medicineId)?.nameAr,
          available: item.availableQuantity,
          expiry: item.expiryDate,
          daysLeft: item.daysToExpiry,
          batch: item.batchNumber,
        }));
        return { type, generatedAt: new Date().toISOString(), params, summary: { count: rows.length }, rows };
      }
      case "purchase_trends": {
        const monthly = {};
        orders.forEach((o) => {
          const month = o.createdAt.slice(0, 7);
          if (!monthly[month]) monthly[month] = { orders: 0, total: 0 };
          monthly[month].orders++;
          monthly[month].total += o.total;
        });
        const rows = Object.entries(monthly).map(([month, data]) => ({ month, ...data }));
        return { type, generatedAt: new Date().toISOString(), params, summary: { totalOrders: orders.length, totalSpent: orders.reduce((s, o) => s + o.total, 0) }, rows };
      }
      case "supplier_performance": {
        const suppliers = await this.getSuppliers();
        const rows = suppliers.map((s) => ({
          warehouse: s.warehouse.nameAr,
          orders: s.totalOrders,
          spent: s.totalSpent,
          avgDelivery: s.avgDeliveryDays,
          rating: s.rating,
        }));
        return { type, generatedAt: new Date().toISOString(), params, summary: { activeSuppliers: suppliers.filter((s) => s.relationshipStatus === "active").length }, rows };
      }
      default:
        return { type, generatedAt: new Date().toISOString(), params, summary: {}, rows: [] };
    }
  }

  // ============================================================================
  // Profile
  // ============================================================================

  async getProfile() {
    await this.delay(50);
    return getStored(STORAGE_KEYS.PHARMACIST_PROFILE);
  }

  async updateProfile(data) {
    await this.delay(200);
    const profile = getStored(STORAGE_KEYS.PHARMACIST_PROFILE);
    const updated = { ...profile, ...data, updatedAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.PHARMACIST_PROFILE, updated);
    return updated;
  }

  // ============================================================================
  // Notifications
  // ============================================================================

  async getNotifications() {
    await this.delay(50);
    return getStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async markNotificationRead(id) {
    await this.delay(50);
    const notifications = getStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS);
    const updated = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    setStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS, updated);
  }

  async markAllNotificationsRead() {
    await this.delay(50);
    const notifications = getStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS);
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setStored(STORAGE_KEYS.PHARMACIST_NOTIFICATIONS, updated);
  }

  // ============================================================================
  // Recent Searches
  // ============================================================================

  async getRecentSearches() {
    await this.delay(50);
    return getStored(STORAGE_KEYS.PHARMACIST_RECENT_SEARCHES);
  }

  async addRecentSearch(query) {
    await this.delay(50);
    const searches = getStored(STORAGE_KEYS.PHARMACIST_RECENT_SEARCHES);
    const q = String(query || "").trim();
    if (!q) return searches;
    const updated = [q, ...searches.filter((s) => s !== q)].slice(0, 10);
    setStored(STORAGE_KEYS.PHARMACIST_RECENT_SEARCHES, updated);
    return updated;
  }

  // ============================================================================
  // Demo Reset
  // ============================================================================

  async resetDemo() {
    await this.delay(500);
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    initializeDemoData();
    // Reload page to reset all state
    if (typeof window !== "undefined") window.location.reload();
  }

  // ============================================================================
  // Helpers
  // ============================================================================

  enrichOffer(offer) {
    return {
      ...offer,
      medicine: getMedicine(offer.medicineId),
      warehouse: getWarehouse(offer.warehouseId),
      effectivePrice: calculateEffectivePrice(offer.price, offer.discountPercentage, offer.discountFlat),
    };
  }

  enrichOrder(order) {
    return {
      ...order,
      warehouse: getWarehouse(order.warehouseId),
      items: order.items.map((item) => ({ ...item, medicine: getMedicine(item.medicineId) })),
    };
  }

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const mockPharmacistService = new MockPharmacistService();