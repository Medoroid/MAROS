/**
 * Warehouse demo service.
 *
 * Integration contract:
 * - Purchase orders are the SAME records created by the pharmacist portal
 *   (`maros-pharmacist-v1`). This service never creates a second order model.
 * - Warehouse decisions update the pharmacist order, its statusHistory and a
 *   pharmacist notification. Historical item prices are copied, never recomputed.
 * - Warehouse catalogue/inventory/offers live in `maros-warehouse-v2`.
 * - Every method is async so the HTTP adapter can replace it unchanged.
 */
import {
  ALLOWED_TRANSITIONS,
  STATUS_LABEL,
  STATUS_NOTE,
  isTransitionAllowed,
} from "@/lib/pharmacist/utils/order-status";
import { getWarehouse } from "@/lib/pharmacist/mock-data/warehouses";
import { pharmacy as demoPharmacy } from "@/lib/pharmacist/mock-data/pharmacy";
import { categories, dosageForms } from "@/lib/pharmacist/mock-data/index";
import {
  readState as readPharmacistState,
  writeState as writePharmacistState,
} from "@/lib/pharmacist/repositories/pharmacist-repository";
import { getRoleSession, ROLE_SCOPES } from "@/lib/auth/role-session";
import { DEMO_WAREHOUSE_ID, warehouseFilterOptions } from "./mock-data";
import { readWarehouseState, writeWarehouseState, resetWarehouseState } from "./repository";

const tick = () => new Promise((resolve) => setTimeout(resolve, 35));
const clone = (v) => JSON.parse(JSON.stringify(v));
const now = () => new Date().toISOString();
const PAGE_SIZE = 10;
const LOW_STOCK_WINDOW_DAYS = 30;

function warehouseSession() {
  const session = getRoleSession(ROLE_SCOPES.WAREHOUSE);
  if (!session?.warehouseId) throw new Error("جلسة المخزن غير صالحة. سجّل الدخول أولًا.");
  return session;
}

function requireText(value, message) {
  if (typeof value !== "string" || !value.trim()) throw new Error(message);
  return value.trim();
}

function numberValue(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function integerValue(value, message) {
  const n = Number(value);
  if (!Number.isInteger(n)) throw new Error(message);
  return n;
}

function round2(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function availabilityOf(quantity, threshold) {
  if (quantity <= 0) return "out_of_stock";
  if (quantity <= threshold) return "low_stock";
  return "in_stock";
}

function dateOnly(value) {
  return String(value ?? "").slice(0, 10);
}

function offerStatus(offer, today = dateOnly(now())) {
  if (!offer.isActive) return "inactive";
  if (dateOnly(offer.validFrom) > today) return "scheduled";
  if (dateOnly(offer.validTo) < today) return "expired";
  return "active";
}

function offerPrice(offer, inventory) {
  const base = round2(inventory?.basePrice ?? 0);
  const discount = Math.min(90, Math.max(0, numberValue(offer?.discountPercentage)));
  return round2(base * (1 - discount / 100));
}

function indexBy(items, key) {
  return new Map(items.map((item) => [item[key], item]));
}

function pharmacyView() {
  return {
    id: demoPharmacy.id,
    name: demoPharmacy.name,
    pharmacistName: demoPharmacy.pharmacistName,
    phone: demoPharmacy.phone,
    address: demoPharmacy.address,
    licenseNumber: demoPharmacy.licenseNumber,
  };
}

function warehouseActions(status) {
  const actions = {
    pending: [{ status: "under_review", label: "بدء المراجعة", variant: "primary" }],
    under_review: [
      { status: "accepted", label: "قبول الطلب", variant: "teal" },
      { status: "rejected", label: "رفض الطلب", variant: "danger", requiresReason: true },
    ],
    accepted: [{ status: "preparing", label: "بدء التجهيز", variant: "primary" }],
    preparing: [{ status: "ready", label: "تحديد كجاهز للتسليم", variant: "teal" }],
    ready: [{ status: "completed", label: "تأكيد التسليم وإكمال الطلب", variant: "teal" }],
  };
  return actions[status] ?? [];
}

function enrichOrder(order, catalogIndex) {
  if (!order) return null;
  const warehouse = getWarehouse(order.warehouseId);
  return {
    ...order,
    pharmacy: pharmacyView(),
    warehouse: warehouse
      ? { id: warehouse.id, name: warehouse.nameAr, nameEn: warehouse.name, area: warehouse.area, phone: warehouse.phone, email: warehouse.email }
      : { id: order.warehouseId, name: order.warehouseId, nameEn: order.warehouseId },
    items: order.items.map((item) => {
      const medicine = catalogIndex.get(item.medicineId);
      return {
        ...item,
        medicine: medicine
          ? { id: medicine.id, medicineId: medicine.medicineId, name: medicine.name, nameAr: medicine.nameAr, form: medicine.form, strength: medicine.strength, packSize: medicine.packSize, category: medicine.category }
          : { id: item.medicineId, medicineId: item.medicineId, name: item.medicineId, nameAr: item.medicineId, form: "—", strength: "—", packSize: "—", category: "other" },
      };
    }),
    itemCount: order.items.length,
    totalQuantity: order.items.reduce((sum, i) => sum + i.quantity, 0),
    actions: warehouseActions(order.status),
    canDecide: warehouseActions(order.status).length > 0,
  };
}

function withReads(state) {
  return state.notifications
    .map((notification) => ({ ...notification, read: Boolean(state.reads[notification.id]) || Boolean(notification.read) }))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function buildIncomingNotifications(state, orders) {
  const existing = new Set(state.notifications.map((n) => n.id));
  const catalogIndex = indexBy(state.catalog, "medicineId");
  const newItems = [];

  for (const order of state.settings?.newOrderAlerts === false ? [] : orders) {
    if (!["pending", "under_review"].includes(order.status)) continue;
    if (existing.has(`wh-order-${order.id}`)) continue;
    const first = order.items[0];
    const medicine = first ? catalogIndex.get(first.medicineId) : null;
    newItems.push({
      id: `wh-order-${order.id}`,
      type: "new_order",
      title: order.status === "pending" ? "طلب شراء جديد من صيدلية" : "طلب شراء تحت المراجعة",
      body: `الطلب ${order.orderNumber} — ${order.items.length} صنف${medicine ? `، أولها ${medicine.nameAr}` : ""}.`,
      href: `/warehouse/orders/${order.id}`,
      orderId: order.id,
      createdAt: order.createdAt,
      read: false,
      demo: true,
    });
  }

  for (const item of state.settings?.lowStockAlerts === false ? [] : state.inventory) {
    const catalog = catalogIndex.get(item.medicineId);
    if (!catalog) continue;
    const available = item.quantity - item.reservedQuantity;
    if (available <= 0) {
      const id = `wh-out-${item.medicineId}`;
      if (existing.has(id)) continue;
      newItems.push({
        id,
        type: "out_of_stock",
        title: "دواء غير متوفر في المخزن",
        body: `${catalog.nameAr} (${catalog.strength}) رصيده المتاح صفر. راجع المخزون.`,
        href: `/warehouse/inventory?medicine=${item.medicineId}`,
        medicineId: item.medicineId,
        createdAt: now(),
        read: false,
        demo: true,
      });
    } else if (available <= item.minThreshold) {
      const id = `wh-low-${item.medicineId}`;
      if (existing.has(id)) continue;
      newItems.push({
        id,
        type: "low_stock",
        title: "تنبيه انخفاض مخزون",
        body: `${catalog.nameAr} — المتاح ${available}، حد التنبيه ${item.minThreshold}.`,
        href: `/warehouse/inventory?medicine=${item.medicineId}`,
        medicineId: item.medicineId,
        createdAt: now(),
        read: false,
        demo: true,
      });
    }
  }

  const today = Date.parse(`${dateOnly(now())}T00:00:00Z`);
  for (const offer of state.settings?.offerExpiryAlerts === false ? [] : state.offers) {
    if (offerStatus(offer) !== "active") continue;
    const daysLeft = Math.ceil((Date.parse(`${offer.validTo}T00:00:00Z`) - today) / 86400000);
    if (daysLeft < 0 || daysLeft > LOW_STOCK_WINDOW_DAYS) continue;
    const id = `wh-offer-${offer.id}`;
    if (existing.has(id)) continue;
    const catalog = catalogIndex.get(offer.medicineId);
    newItems.push({
      id,
      type: "offer_expiring",
      title: "عرض قارب على الانتهاء",
      body: `${catalog?.nameAr ?? offer.medicineId} — العرض ينتهي في ${offer.validTo} (${daysLeft} يومًا).`,
      href: `/warehouse/offers/${offer.id}/edit`,
      offerId: offer.id,
      createdAt: now(),
      read: false,
      demo: true,
    });
  }

  return newItems;
}

function scopedOrders() {
  warehouseSession();
  return readPharmacistState().orders.filter((order) => order.warehouseId === DEMO_WAREHOUSE_ID);
}

function syncNotifications() {
  const state = readWarehouseState();
  const orders = scopedOrders();
  const additions = buildIncomingNotifications(state, orders);
  if (!additions.length) return state;
  return writeWarehouseState((draft) => {
    draft.notifications = [...additions, ...draft.notifications];
    return draft;
  });
}

function catalogWithInventory(state, includeUnpublished = true) {
  const inventoryIndex = indexBy(state.inventory, "medicineId");
  const offerIndex = indexBy(state.offers, "medicineId");
  return state.catalog
    .filter((medicine) => includeUnpublished || medicine.isPublished)
    .map((medicine) => {
      const inventory = inventoryIndex.get(medicine.medicineId);
      const offer = offerIndex.get(medicine.medicineId);
      const quantity = inventory?.quantity ?? 0;
      const reserved = inventory?.reservedQuantity ?? 0;
      return {
        ...medicine,
        inventory: inventory ?? null,
        offer: offer ?? null,
        quantity,
        reservedQuantity: reserved,
        availableQuantity: Math.max(0, quantity - reserved),
        minThreshold: inventory?.minThreshold ?? 0,
        basePrice: inventory?.basePrice ?? 0,
        effectivePrice: offer ? offerPrice(offer, inventory) : inventory?.basePrice ?? 0,
        availability: availabilityOf(Math.max(0, quantity - reserved), inventory?.minThreshold ?? 0),
        published: Boolean(medicine.isPublished),
      };
    });
}

function validateMedicinePayload(payload, state, currentId) {
  const errors = {};
  if (!payload.nameAr?.trim()) errors.nameAr = "الاسم العربي مطلوب.";
  if (!payload.name?.trim()) errors.name = "الاسم الإنجليزي مطلوب.";
  if (!payload.category?.trim()) errors.category = "التصنيف مطلوب.";
  if (!payload.form?.trim()) errors.form = "الشكل الدوائي مطلوب.";
  const barcode = String(payload.barcode ?? "").trim();
  if (barcode) {
    const duplicate = state.catalog.find((m) => m.barcode === barcode && m.id !== currentId);
    if (duplicate) errors.barcode = "الباركود مستخدم بالفعل في كتالوج هذا المخزن.";
  }
  const price = Number(payload.sellPrice);
  if (!Number.isFinite(price) || price <= 0) errors.sellPrice = "سعر البيع يجب أن يكون أكبر من صفر.";
  if (payload.quantity !== undefined) {
    const quantity = Number(payload.quantity);
    if (!Number.isInteger(quantity) || quantity < 0) errors.quantity = "الكمية يجب أن تكون عددًا صحيحًا غير سالب.";
  }
  if (payload.minThreshold !== undefined) {
    const threshold = Number(payload.minThreshold);
    if (!Number.isInteger(threshold) || threshold < 0) errors.minThreshold = "حد التنبيه يجب أن يكون عددًا صحيحًا غير سالب.";
  }
  return errors;
}

export class MockWarehouseService {
  async getSession() {
    await tick();
    return getRoleSession(ROLE_SCOPES.WAREHOUSE);
  }

  async logout() {
    await tick();
    const { logoutRole } = await import("@/lib/auth/role-session");
    await logoutRole(ROLE_SCOPES.WAREHOUSE);
  }

  async getProfile() {
    await tick();
    warehouseSession();
    return readWarehouseState().profile;
  }

  async updateProfile(payload) {
    await tick();
    warehouseSession();
    const next = {
      name: requireText(payload.name, "اسم المخزن مطلوب."),
      legalName: requireText(payload.legalName, "الاسم التجاري مطلوب."),
      phone: requireText(payload.phone, "رقم التواصل مطلوب."),
      email: requireText(payload.email, "البريد الإلكتروني مطلوب."),
      address: requireText(payload.address, "العنوان مطلوب."),
      area: String(payload.area ?? "").trim(),
      contactPerson: requireText(payload.contactPerson, "مسؤول الحساب مطلوب."),
      workingHours: String(payload.workingHours ?? "").trim(),
    };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email)) throw new Error("البريد الإلكتروني غير صالح.");
    return writeWarehouseState((draft) => {
      draft.profile = { ...draft.profile, ...next, updatedAt: now() };
      return draft;
    }).profile;
  }

  async getSettings() {
    await tick();
    warehouseSession();
    return readWarehouseState().settings;
  }

  async updateSettings(patch) {
    await tick();
    warehouseSession();
    const allowed = ["lowStockAlerts", "newOrderAlerts", "offerExpiryAlerts", "weeklySummary", "preferredLanguage"];
    const clean = Object.fromEntries(Object.entries(patch).filter(([key]) => allowed.includes(key)));
    return writeWarehouseState((draft) => {
      draft.settings = { ...draft.settings, ...clean, updatedAt: now() };
      return draft;
    }).settings;
  }

  async getFilterOptions() {
    await tick();
    warehouseSession();
    return {
      categories: categories.map((c) => ({ id: c.id, label: c.label, labelEn: c.label })),
      forms: dosageForms,
      stockStatuses: warehouseFilterOptions.stockStatuses,
    };
  }

  async getDashboard() {
    await tick();
    const state = syncNotifications();
    const orders = scopedOrders();
    const rows = catalogWithInventory(state);
    const pending = orders.filter((o) => o.status === "pending");
    const low = rows
      .filter((row) => row.availability === "low_stock")
      .sort((a, b) => a.availableQuantity - b.availableQuantity);
    const unavailable = rows.filter((row) => row.availability === "out_of_stock");
    const orderItems = orders
      .filter((o) => !["rejected", "cancelled"].includes(o.status))
      .flatMap((o) => o.items);
    const topMap = new Map();
    for (const item of orderItems) {
      const current = topMap.get(item.medicineId) ?? { medicineId: item.medicineId, quantity: 0, orders: 0, value: 0 };
      current.quantity += item.quantity;
      current.orders += 1;
      current.value += item.lineTotal;
      topMap.set(item.medicineId, current);
    }
    const medicineIndex = indexBy(state.catalog, "medicineId");
    const topMedicines = [...topMap.values()]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5)
      .map((row) => ({
        ...row,
        medicine: medicineIndex.get(row.medicineId) ?? { nameAr: row.medicineId, name: row.medicineId },
      }));

    const atLimit = now();
    const thirtyDaysAgo = Date.parse(atLimit) - 30 * 86400000;
    const valueLast30Days = orders
      .filter((o) => Date.parse(o.createdAt) >= thirtyDaysAgo)
      .reduce((sum, o) => sum + o.total, 0);

    const activity = [
      ...state.movements.slice(-8).map((m) => ({
        id: m.id,
        at: m.at,
        kind: "inventory",
        title: `حركة مخزون — ${state.catalog.find((c) => c.medicineId === m.medicineId)?.nameAr ?? m.medicineId}`,
        body: `${m.type} · ${m.previousQuantity} → ${m.newQuantity} · ${m.reason}`,
      })),
      ...orders.flatMap((o) =>
        o.statusHistory.slice(-2).map((h) => ({
          id: `${o.id}-${h.at}`,
          at: h.at,
          kind: "order",
          title: `${o.orderNumber} — ${STATUS_LABEL[h.status] ?? h.status}`,
          body: h.note ?? "",
        })),
      ),
    ]
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .slice(0, 8);

    const catalogIndex = medicineIndex;
    const enrichedOrders = orders
      .map((o) => enrichOrder(o, catalogIndex))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return {
      metrics: {
        totalMedicines: rows.length,
        availableMedicines: rows.filter((r) => r.availability === "in_stock").length,
        lowStockMedicines: low.length,
        unavailableMedicines: unavailable.length,
        totalOrders: orders.length,
        newOrders: pending.length,
        underReviewOrders: orders.filter((o) => o.status === "under_review").length,
        acceptedOrders: orders.filter((o) => o.status === "accepted").length,
        preparingOrders: orders.filter((o) => o.status === "preparing").length,
        completedOrders: orders.filter((o) => o.status === "completed").length,
        rejectedOrders: orders.filter((o) => o.status === "rejected").length,
        totalOrderValue: orders.reduce((sum, o) => sum + o.total, 0),
        valueLast30Days,
        activeOffers: state.offers.filter((o) => offerStatus(o) === "active").length,
      },
      recentOrders: enrichedOrders.slice(0, 5),
      pendingOrders: enrichedOrders.filter((o) => ["pending", "under_review"].includes(o.status)).slice(0, 5),
      lowStockAlerts: low.slice(0, 5),
      unavailableAlerts: unavailable.slice(0, 5),
      topMedicines,
      recentActivity: activity,
      notifications: withReads(state).slice(0, 5),
      offersExpiring: state.offers
        .filter((o) => offerStatus(o) === "active")
        .filter((o) => {
          const days = Math.ceil((Date.parse(`${o.validTo}T00:00:00Z`) - Date.parse(`${dateOnly(now())}T00:00:00Z`)) / 86400000);
          return days >= 0 && days <= LOW_STOCK_WINDOW_DAYS;
        })
        .slice(0, 4),
    };
  }

  async getCatalog(filters = {}) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const q = String(filters.q ?? "").trim().toLowerCase();
    const page = Math.max(1, integerValue(filters.page ?? 1, "رقم الصفحة غير صحيح."));
    const pageSize = Math.min(50, Math.max(1, integerValue(filters.pageSize ?? PAGE_SIZE, "حجم الصفحة غير صحيح.")));
    let rows = catalogWithInventory(state);

    if (q) {
      rows = rows.filter((m) =>
        [m.name, m.nameAr, m.activeIngredient, m.barcode, m.medicineId, m.id, m.manufacturer]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    if (filters.category) rows = rows.filter((m) => m.category === filters.category);
    if (filters.form) rows = rows.filter((m) => m.form === filters.form);
    if (filters.stock) rows = rows.filter((m) => m.availability === filters.stock);
    if (filters.published === "true") rows = rows.filter((m) => m.isPublished);
    if (filters.published === "false") rows = rows.filter((m) => !m.isPublished);

    const sorters = {
      name_asc: (a, b) => a.nameAr.localeCompare(b.nameAr, "ar"),
      name_desc: (a, b) => b.nameAr.localeCompare(a.nameAr, "ar"),
      price_asc: (a, b) => a.effectivePrice - b.effectivePrice,
      price_desc: (a, b) => b.effectivePrice - a.effectivePrice,
      quantity_asc: (a, b) => a.availableQuantity - b.availableQuantity,
      quantity_desc: (a, b) => b.availableQuantity - a.availableQuantity,
      updated_desc: (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    };
    rows = [...rows].sort(sorters[filters.sort] ?? sorters.name_asc);

    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, pages);
    return {
      items: rows.slice((safePage - 1) * pageSize, safePage * pageSize),
      total,
      page: safePage,
      pages,
      pageSize,
      available: rows.filter((r) => r.availability === "in_stock").length,
      low: rows.filter((r) => r.availability === "low_stock").length,
      out: rows.filter((r) => r.availability === "out_of_stock").length,
    };
  }

  async getMedicine(id) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const medicine = state.catalog.find((m) => m.id === id || m.medicineId === id);
    if (!medicine) return null;
    const row = catalogWithInventory(state).find((m) => m.id === medicine.id);
    const offers = state.offers
      .filter((o) => o.medicineId === medicine.medicineId)
      .map((o) => ({ ...o, status: offerStatus(o), price: offerPrice(o, row.inventory), originalPrice: row.inventory?.basePrice ?? 0 }));
    const movements = state.movements
      .filter((m) => m.medicineId === medicine.medicineId)
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    const orders = scopedOrders()
      .filter((o) => o.items.some((i) => i.medicineId === medicine.medicineId))
      .map((o) => enrichOrder(o, indexBy(state.catalog, "medicineId")))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return { medicine: row, offers, movements, orders, inventory: row.inventory };
  }

  async createMedicine(payload) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const errors = validateMedicinePayload(payload, state);
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    const medicineId = `wm-${Date.now()}`;
    let id = medicineId;
    let n = 1;
    while (state.catalog.some((m) => m.id === id)) id = `${medicineId}-${n++}`;
    const at = now();
    const quantity = integerValue(payload.quantity ?? 0, "الكمية غير صحيحة.");
    if (quantity < 0) throw new Error("الكمية لا يمكن أن تكون سالبة.");
    const minThreshold = integerValue(payload.minThreshold ?? 5, "حد التنبيه غير صحيح.");
    const medicine = {
      id,
      medicineId: id.replace(/^wm-/, ""),
      warehouseId: DEMO_WAREHOUSE_ID,
      name: String(payload.name).trim(),
      nameAr: String(payload.nameAr).trim(),
      activeIngredient: String(payload.activeIngredient ?? "").trim(),
      strength: String(payload.strength ?? "").trim(),
      form: String(payload.form).trim(),
      packSize: String(payload.packSize ?? "").trim(),
      category: String(payload.category).trim(),
      manufacturer: String(payload.manufacturer ?? "").trim(),
      barcode: String(payload.barcode ?? "").trim(),
      description: String(payload.description ?? "").slice(0, 2000),
      imageUrl: String(payload.imageUrl ?? "").trim(),
      requiresPrescription: Boolean(payload.requiresPrescription),
      isPublished: payload.isPublished !== false,
      isDemo: true,
      createdAt: at,
      updatedAt: at,
    };
    const price = round2(payload.sellPrice);
    const inventory = {
      id: `inv-${id}`,
      medicineId: medicine.medicineId,
      warehouseId: DEMO_WAREHOUSE_ID,
      quantity,
      reservedQuantity: 0,
      minThreshold,
      basePrice: price,
      updatedAt: at,
    };
    const movement = {
      id: `mv-${Date.now()}`,
      warehouseId: DEMO_WAREHOUSE_ID,
      medicineId: medicine.medicineId,
      type: "initial",
      delta: quantity,
      quantity,
      previousQuantity: 0,
      newQuantity: quantity,
      previousReserved: 0,
      newReserved: 0,
      reason: "إضافة دواء جديد للمخزن",
      at,
      user: state.profile.contactPerson,
      demo: true,
    };
    const notification = {
      id: `wh-med-created-${Date.now()}`,
      type: "inventory",
      title: "تمت إضافة دواء جديد",
      body: `${medicine.nameAr} أُضيف إلى كتالوج المخزن برصيد ${quantity}.`,
      href: `/warehouse/medicines/${medicine.id}`,
      medicineId: medicine.medicineId,
      createdAt: at,
      read: false,
      demo: true,
    };
    writeWarehouseState((draft) => {
      draft.catalog.push(medicine);
      draft.inventory.push(inventory);
      draft.movements.push(movement);
      draft.notifications.unshift(notification);
      return draft;
    });
    return this.getMedicine(medicine.id);
  }

  async updateMedicine(id, payload) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const current = state.catalog.find((m) => m.id === id || m.medicineId === id);
    if (!current) throw new Error("الدواء غير موجود في كتالوج هذا المخزن.");
    const errors = validateMedicinePayload(payload, state, current.id);
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    const inventory = state.inventory.find((i) => i.medicineId === current.medicineId);
    if (!inventory) throw new Error("سجل مخزون الدواء غير موجود.");
    const at = now();
    const newPrice = round2(payload.sellPrice);
    const priceChanged = newPrice !== inventory.basePrice;
    const updated = {
      ...current,
      name: String(payload.name).trim(),
      nameAr: String(payload.nameAr).trim(),
      activeIngredient: String(payload.activeIngredient ?? "").trim(),
      strength: String(payload.strength ?? "").trim(),
      form: String(payload.form).trim(),
      packSize: String(payload.packSize ?? "").trim(),
      category: String(payload.category).trim(),
      manufacturer: String(payload.manufacturer ?? "").trim(),
      barcode: String(payload.barcode ?? "").trim(),
      description: String(payload.description ?? "").slice(0, 2000),
      imageUrl: String(payload.imageUrl ?? "").trim(),
      requiresPrescription: Boolean(payload.requiresPrescription),
      isPublished: payload.isPublished !== false,
      updatedAt: at,
    };
    writeWarehouseState((draft) => {
      draft.catalog = draft.catalog.map((m) => (m.id === current.id ? updated : m));
      const inv = draft.inventory.find((i) => i.medicineId === current.medicineId);
      if (inv && priceChanged) {
        const previous = inv.basePrice;
        inv.basePrice = newPrice;
        inv.updatedAt = at;
        draft.movements.push({
          id: `mv-price-${Date.now()}`,
          warehouseId: DEMO_WAREHOUSE_ID,
          medicineId: current.medicineId,
          type: "price_change",
          delta: 0,
          quantity: inv.quantity,
          previousQuantity: inv.quantity,
          newQuantity: inv.quantity,
          previousReserved: inv.reservedQuantity,
          newReserved: inv.reservedQuantity,
          previousPrice: previous,
          newPrice,
          reason: "تعديل سعر البيع للصيدليات",
          at,
          user: draft.profile.contactPerson,
          demo: true,
        });
      }
      return draft;
    });
    return this.getMedicine(current.id);
  }

  async getInventory(filters = {}) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const q = String(filters.q ?? "").trim().toLowerCase();
    const page = Math.max(1, integerValue(filters.page ?? 1, "رقم الصفحة غير صحيح."));
    let rows = catalogWithInventory(state);
    if (q) {
      rows = rows.filter((m) => [m.nameAr, m.name, m.barcode, m.medicineId].join(" ").toLowerCase().includes(q));
    }
    if (filters.medicine) rows = rows.filter((m) => m.medicineId === filters.medicine || m.id === filters.medicine);
    if (filters.stock) rows = rows.filter((m) => m.availability === filters.stock);
    const sorters = {
      quantity_asc: (a, b) => a.availableQuantity - b.availableQuantity,
      quantity_desc: (a, b) => b.availableQuantity - a.availableQuantity,
      threshold_asc: (a, b) => a.minThreshold - b.minThreshold,
      name_asc: (a, b) => a.nameAr.localeCompare(b.nameAr, "ar"),
    };
    rows = [...rows].sort(sorters[filters.sort] ?? sorters.quantity_asc);
    const total = rows.length;
    const pageSize = filters.pageSize ?? 15;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, pages);
    return {
      items: rows.slice((safePage - 1) * pageSize, safePage * pageSize),
      total,
      page: safePage,
      pages,
      pageSize,
      summary: {
        available: rows.filter((r) => r.availability === "in_stock").length,
        low: rows.filter((r) => r.availability === "low_stock").length,
        out: rows.filter((r) => r.availability === "out_of_stock").length,
        totalQuantity: rows.reduce((sum, r) => sum + r.quantity, 0),
        reservedQuantity: rows.reduce((sum, r) => sum + r.reservedQuantity, 0),
      },
    };
  }

  async updateInventory(medicineId, payload) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const medicine = state.catalog.find((m) => m.id === medicineId || m.medicineId === medicineId);
    if (!medicine) throw new Error("لا يمكن تعديل مخزون دواء غير موجود.");
    const inventory = state.inventory.find((i) => i.medicineId === medicine.medicineId);
    if (!inventory) throw new Error("سجل المخزون غير موجود.");
    const type = String(payload.type ?? "");
    if (!["add", "deduct", "adjust"].includes(type)) throw new Error("نوع حركة المخزون غير معروف.");
    const reason = requireText(payload.reason, "سبب تعديل المخزون مطلوب.");
    if (reason.length < 3) throw new Error("اكتب سببًا واضحًا لتعديل المخزون.");
    const quantity = integerValue(payload.quantity, "الكمية يجب أن تكون عددًا صحيحًا.");
    if (quantity < 0) throw new Error("لا يمكن إدخال كمية سالبة.");
    if ((type === "add" || type === "deduct") && quantity <= 0) throw new Error("الكمية يجب أن تكون أكبر من صفر.");
    const previousQuantity = inventory.quantity;
    const previousReserved = inventory.reservedQuantity;
    let newQuantity = previousQuantity;
    if (type === "add") newQuantity = previousQuantity + quantity;
    if (type === "deduct") newQuantity = previousQuantity - quantity;
    if (type === "adjust") newQuantity = quantity;
    if (newQuantity < 0) throw new Error("لا يمكن أن يصبح المخزون سالبًا.");
    if (newQuantity < previousReserved) throw new Error("لا يمكن تخفيض المخزون تحت الكمية المحجوزة لطلبات مقبولة.");
    const at = now();
    const movement = {
      id: `mv-${Date.now()}-${state.movements.length}`,
      warehouseId: DEMO_WAREHOUSE_ID,
      medicineId: medicine.medicineId,
      type,
      delta: newQuantity - previousQuantity,
      quantity: Math.abs(newQuantity - previousQuantity),
      previousQuantity,
      newQuantity,
      previousReserved,
      newReserved: previousReserved,
      reason,
      at,
      user: state.profile.contactPerson,
      demo: true,
    };
    const result = writeWarehouseState((draft) => {
      const inv = draft.inventory.find((i) => i.medicineId === medicine.medicineId);
      inv.quantity = newQuantity;
      inv.updatedAt = at;
      draft.movements.push(movement);
      return draft;
    });
    const inv = result.inventory.find((i) => i.medicineId === medicine.medicineId);
    return { ...inventory, ...inv, medicine: { ...medicine } };
  }

  async getMovements(filters = {}) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const catalogIndex = indexBy(state.catalog, "medicineId");
    const q = String(filters.q ?? "").trim().toLowerCase();
    const page = Math.max(1, integerValue(filters.page ?? 1, "رقم الصفحة غير صحيح."));
    let rows = state.movements.map((m) => ({
      ...m,
      medicine: catalogIndex.get(m.medicineId) ?? { nameAr: m.medicineId, name: m.medicineId },
      typeLabel:
        { initial: "رصيد افتتاحي", add: "إضافة", deduct: "خصم", adjust: "تسوية", reserve: "حجز", sale: "بيع/تسليم", price_change: "تعديل سعر" }[
          m.type
        ] ?? m.type,
    }));
    if (filters.medicine) rows = rows.filter((m) => m.medicineId === filters.medicine);
    if (filters.type) rows = rows.filter((m) => m.type === filters.type);
    if (q) rows = rows.filter((m) => [m.medicine?.nameAr, m.medicine?.name, m.reason, m.user].join(" ").toLowerCase().includes(q));
    rows = rows.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    const total = rows.length;
    const pageSize = filters.pageSize ?? 15;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, pages);
    return { items: rows.slice((safePage - 1) * pageSize, safePage * pageSize), total, page: safePage, pages, pageSize };
  }

  async getOffers(filters = {}) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const catalogIndex = indexBy(state.catalog, "medicineId");
    const inventoryIndex = indexBy(state.inventory, "medicineId");
    const q = String(filters.q ?? "").trim().toLowerCase();
    let rows = state.offers.map((offer) => {
      const inventory = inventoryIndex.get(offer.medicineId);
      const medicine = catalogIndex.get(offer.medicineId);
      const available = Math.max(0, (inventory?.quantity ?? 0) - (inventory?.reservedQuantity ?? 0));
      return {
        ...offer,
        medicine,
        inventory,
        status: offerStatus(offer),
        originalPrice: inventory?.basePrice ?? 0,
        price: offerPrice(offer, inventory),
        availableQuantity: available,
        availability: availabilityOf(available, inventory?.minThreshold ?? 0),
      };
    });
    if (q) {
      rows = rows.filter((o) => [o.medicine?.nameAr, o.medicine?.name, o.medicineId].join(" ").toLowerCase().includes(q));
    }
    if (filters.status) rows = rows.filter((o) => o.status === filters.status);
    rows = rows.sort((a, b) => {
      if (filters.sort === "discount") return b.discountPercentage - a.discountPercentage;
      return Date.parse(a.validTo) - Date.parse(b.validTo);
    });
    return {
      items: rows,
      total: rows.length,
      counts: {
        active: rows.filter((o) => o.status === "active").length,
        scheduled: rows.filter((o) => o.status === "scheduled").length,
        expired: rows.filter((o) => o.status === "expired").length,
        inactive: rows.filter((o) => o.status === "inactive").length,
      },
    };
  }

  async getOffer(id) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const offer = state.offers.find((o) => o.id === id);
    if (!offer) return null;
    const catalogIndex = indexBy(state.catalog, "medicineId");
    const inventoryIndex = indexBy(state.inventory, "medicineId");
    const inventory = inventoryIndex.get(offer.medicineId);
    return {
      ...offer,
      medicine: catalogIndex.get(offer.medicineId),
      inventory,
      status: offerStatus(offer),
      originalPrice: inventory?.basePrice ?? 0,
      price: offerPrice(offer, inventory),
    };
  }

  validateOffer(payload, state, currentId) {
    const errors = {};
    const medicine = state.catalog.find((m) => m.medicineId === payload.medicineId || m.id === payload.medicineId);
    if (!medicine) errors.medicineId = "اختر دواءً موجودًا في كتالوج المخزن.";
    const discount = Number(payload.discountPercentage);
    if (!Number.isFinite(discount) || discount < 0 || discount > 90) errors.discountPercentage = "نسبة الخصم يجب أن تكون بين 0 و90.";
    const minQty = Number(payload.minimumOrderQuantity);
    if (!Number.isInteger(minQty) || minQty < 1) errors.minimumOrderQuantity = "أقل كمية للطلب يجب أن تكون عددًا صحيحًا أكبر من صفر.";
    const from = dateOnly(payload.validFrom);
    const to = dateOnly(payload.validTo);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) errors.validFrom = "تاريخ البداية مطلوب.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(to)) errors.validTo = "تاريخ النهاية مطلوب.";
    if (from && to && from > to) errors.validTo = "تاريخ النهاية يجب أن يكون بعد البداية.";
    const overlap = state.offers.find(
      (o) => o.medicineId === (medicine?.medicineId ?? payload.medicineId) && o.id !== currentId && ["active", "scheduled"].includes(offerStatus(o)),
    );
    if (overlap && !currentId) errors.medicineId = "يوجد عرض نشط أو مجدول لهذا الدواء. عدّل العرض الحالي بدلًا من إنشاء عرض متعارض.";
    return errors;
  }

  async createOffer(payload) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const errors = this.validateOffer(payload, state);
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    const medicine = state.catalog.find((m) => m.medicineId === payload.medicineId || m.id === payload.medicineId);
    const at = now();
    const offer = {
      id: `wo-${Date.now()}`,
      medicineId: medicine.medicineId,
      warehouseId: DEMO_WAREHOUSE_ID,
      discountPercentage: round2(payload.discountPercentage),
      minimumOrderQuantity: Number(payload.minimumOrderQuantity),
      validFrom: dateOnly(payload.validFrom),
      validTo: dateOnly(payload.validTo),
      isActive: payload.isActive !== false,
      isDemo: true,
      createdAt: at,
      updatedAt: at,
    };
    writeWarehouseState((draft) => {
      draft.offers.push(offer);
      return draft;
    });
    return this.getOffer(offer.id);
  }

  async updateOffer(id, payload) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const current = state.offers.find((o) => o.id === id);
    if (!current) throw new Error("العرض غير موجود.");
    const errors = this.validateOffer({ ...current, ...payload }, state, id);
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
    const updated = {
      ...current,
      discountPercentage: round2(payload.discountPercentage),
      minimumOrderQuantity: Number(payload.minimumOrderQuantity),
      validFrom: dateOnly(payload.validFrom),
      validTo: dateOnly(payload.validTo),
      isActive: payload.isActive !== false,
      updatedAt: now(),
    };
    writeWarehouseState((draft) => {
      draft.offers = draft.offers.map((o) => (o.id === id ? updated : o));
      return draft;
    });
    return this.getOffer(id);
  }

  async toggleOffer(id) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const offer = state.offers.find((o) => o.id === id);
    if (!offer) throw new Error("العرض غير موجود.");
    writeWarehouseState((draft) => {
      const target = draft.offers.find((o) => o.id === id);
      target.isActive = !target.isActive;
      target.updatedAt = now();
      return draft;
    });
    return this.getOffer(id);
  }

  async getOrders(filters = {}) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const catalogIndex = indexBy(state.catalog, "medicineId");
    const q = String(filters.q ?? "").trim().toLowerCase();
    const page = Math.max(1, integerValue(filters.page ?? 1, "رقم الصفحة غير صحيح."));
    const pageSize = Math.min(50, Math.max(1, integerValue(filters.pageSize ?? PAGE_SIZE, "حجم الصفحة غير صحيح.")));
    let rows = scopedOrders().map((o) => enrichOrder(o, catalogIndex));
    if (q) {
      rows = rows.filter((o) =>
        [o.orderNumber, o.pharmacy?.name, o.pharmacy?.pharmacistName, ...o.items.map((i) => i.medicine?.nameAr ?? ""), ...o.items.map((i) => i.medicine?.name ?? "")]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    if (filters.status) rows = rows.filter((o) => o.status === filters.status);
    if (filters.dateFrom) rows = rows.filter((o) => dateOnly(o.createdAt) >= filters.dateFrom);
    if (filters.dateTo) rows = rows.filter((o) => dateOnly(o.createdAt) <= filters.dateTo);
    if (filters.minTotal !== undefined && filters.minTotal !== "") rows = rows.filter((o) => o.total >= Number(filters.minTotal));
    if (filters.maxTotal !== undefined && filters.maxTotal !== "") rows = rows.filter((o) => o.total <= Number(filters.maxTotal));
    const sorters = {
      newest: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
      oldest: (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
      value_desc: (a, b) => b.total - a.total,
      value_asc: (a, b) => a.total - b.total,
      status: (a, b) => a.status.localeCompare(b.status),
    };
    rows = [...rows].sort(sorters[filters.sort] ?? sorters.newest);
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, pages);
    const all = scopedOrders();
    return {
      items: rows.slice((safePage - 1) * pageSize, safePage * pageSize),
      total,
      page: safePage,
      pages,
      pageSize,
      counts: {
        all: all.length,
        pending: all.filter((o) => o.status === "pending").length,
        underReview: all.filter((o) => o.status === "under_review").length,
        accepted: all.filter((o) => o.status === "accepted").length,
        preparing: all.filter((o) => o.status === "preparing").length,
        ready: all.filter((o) => o.status === "ready").length,
        completed: all.filter((o) => o.status === "completed").length,
        rejected: all.filter((o) => o.status === "rejected").length,
      },
      totalValue: all.reduce((sum, o) => sum + o.total, 0),
    };
  }

  async getOrder(id) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const order = scopedOrders().find((o) => o.id === id || o.orderNumber === id);
    if (!order) return null;
    return enrichOrder(order, indexBy(state.catalog, "medicineId"));
  }

  async updateOrderStatus(id, status, options = {}) {
    await tick();
    warehouseSession();
    if (!Object.prototype.hasOwnProperty.call(ALLOWED_TRANSITIONS, status)) throw new Error("حالة الطلب غير معروفة.");
    if (!["under_review", "accepted", "rejected", "preparing", "ready", "completed"].includes(status)) {
      throw new Error("هذا الانتقال غير متاح من بوابة المخزن.");
    }
    const pharmacistState = readPharmacistState();
    const order = pharmacistState.orders.find((o) => o.id === id || o.orderNumber === id);
    if (!order) throw new Error("الطلب غير موجود.");
    if (order.warehouseId !== DEMO_WAREHOUSE_ID) throw new Error("لا يمكنك إجراء عملية على طلب تابع لمخزن آخر.");
    if (!isTransitionAllowed(order.status, status)) {
      throw new Error(`انتقال غير مسموح: ${STATUS_LABEL[order.status] ?? order.status} → ${STATUS_LABEL[status] ?? status}.`);
    }
    const reason = String(options.reason ?? "").trim();
    if (status === "rejected" && reason.length < 5) throw new Error("سبب الرفض إلزامي (5 أحرف على الأقل).");

    const state = readWarehouseState();
    const inventoryIndex = indexBy(state.inventory, "medicineId");
    const catalogIndex = indexBy(state.catalog, "medicineId");

    if (status === "accepted") {
      const shortages = [];
      for (const item of order.items) {
        const inv = inventoryIndex.get(item.medicineId);
        const available = inv ? inv.quantity - inv.reservedQuantity : 0;
        if (!inv) shortages.push(`${catalogIndex.get(item.medicineId)?.nameAr ?? item.medicineId}: لا يوجد سجل مخزون`);
        else if (available < item.quantity) shortages.push(`${catalogIndex.get(item.medicineId)?.nameAr ?? item.medicineId}: مطلوب ${item.quantity} ومتاح ${available}`);
      }
      if (shortages.length) throw new Error(`لا يمكن قبول الطلب — الكميات غير كافية: ${shortages.join("؛ ")}.`);
    }

    if (status === "completed") {
      const shortages = [];
      for (const item of order.items) {
        const inv = inventoryIndex.get(item.medicineId);
        if (!inv) {
          shortages.push(`${catalogIndex.get(item.medicineId)?.nameAr ?? item.medicineId}: لا يوجد سجل مخزون`);
          continue;
        }
        const availableForOrder = order.stockReserved ? inv.quantity : inv.quantity - inv.reservedQuantity;
        if (availableForOrder < item.quantity) shortages.push(`${catalogIndex.get(item.medicineId)?.nameAr ?? item.medicineId}: الكمية الحالية لا تكفي للتسليم`);
      }
      if (shortages.length) throw new Error(`لا يمكن إكمال التسليم: ${shortages.join("؛ ")}.`);
    }

    const at = now();
    if (status === "accepted" || status === "completed") {
      writeWarehouseState((draft) => {
        for (const item of order.items) {
          const inv = draft.inventory.find((i) => i.medicineId === item.medicineId);
          if (!inv) continue;
          const previousQuantity = inv.quantity;
          const previousReserved = inv.reservedQuantity;
          if (status === "accepted") {
            inv.reservedQuantity += item.quantity;
          } else {
            inv.quantity -= item.quantity;
            if (order.stockReserved) inv.reservedQuantity = Math.max(0, inv.reservedQuantity - item.quantity);
          }
          inv.updatedAt = at;
          draft.movements.push({
            id: `mv-order-${order.id}-${status}-${item.medicineId}`,
            warehouseId: DEMO_WAREHOUSE_ID,
            medicineId: item.medicineId,
            type: status === "accepted" ? "reserve" : "sale",
            delta: status === "accepted" ? 0 : -item.quantity,
            quantity: item.quantity,
            previousQuantity,
            newQuantity: inv.quantity,
            previousReserved,
            newReserved: inv.reservedQuantity,
            reason: status === "accepted" ? `حجز كمية للطلب ${order.orderNumber}` : `تسليم الطلب ${order.orderNumber}`,
            at,
            user: draft.profile.contactPerson,
            demo: true,
            orderId: order.id,
          });
        }
        return draft;
      });
    }

    const note = reason ? `${STATUS_NOTE[status]} السبب: ${reason}` : STATUS_NOTE[status];
    const event = { status, at, note, actor: "warehouse", demo: true, ...(reason ? { reason } : {}) };
    const updated = {
      ...order,
      status,
      updatedAt: at,
      statusHistory: [...order.statusHistory, event],
      ...(status === "accepted" ? { stockReserved: true, stockReservedAt: at } : {}),
      ...(status === "accepted" || status === "rejected"
        ? { warehouseDecision: { status, at, reason: reason || null, warehouseId: DEMO_WAREHOUSE_ID, demo: true } }
        : {}),
    };
    const notificationType =
      status === "accepted" ? "order_accepted" : status === "rejected" ? "order_rejected" : "status_update";
    const notification = {
      id: `N-WH-${order.id}-${status}-${Date.now()}`,
      type: notificationType,
      title:
        status === "accepted"
          ? `تم قبول الطلب ${order.orderNumber}`
          : status === "rejected"
            ? `تم رفض الطلب ${order.orderNumber}`
            : `تحديث الطلب ${order.orderNumber}`,
      body:
        status === "rejected"
          ? `قرار المخزن: رفض الطلب. السبب: ${reason} (محاكاة تجريبية).`
          : `الحالة الآن: ${STATUS_LABEL[status]} — قرار المخزن (محاكاة تجريبية).`,
      orderId: order.id,
      createdAt: at,
      read: false,
    };
    writePharmacistState((draft) => {
      draft.orders = draft.orders.map((o) => (o.id === order.id ? updated : o));
      draft.notifications = [notification, ...draft.notifications];
      return draft;
    });
    return this.getOrder(order.id);
  }

  async getNotifications(filters = {}) {
    await tick();
    warehouseSession();
    const state = syncNotifications();
    const q = String(filters.q ?? "").trim().toLowerCase();
    let rows = withReads(state);
    if (filters.type) rows = rows.filter((n) => n.type === filters.type);
    if (filters.unread === true || filters.unread === "true") rows = rows.filter((n) => !n.read);
    if (q) rows = rows.filter((n) => [n.title, n.body].join(" ").toLowerCase().includes(q));
    return {
      items: rows,
      total: rows.length,
      unread: rows.filter((n) => !n.read).length,
      counts: {
        all: withReads(state).length,
        new_order: withReads(state).filter((n) => n.type === "new_order").length,
        low_stock: withReads(state).filter((n) => n.type === "low_stock").length,
        out_of_stock: withReads(state).filter((n) => n.type === "out_of_stock").length,
        offer_expiring: withReads(state).filter((n) => n.type === "offer_expiring").length,
        system: withReads(state).filter((n) => n.type === "system").length,
      },
    };
  }

  async markNotificationAsRead(id) {
    await tick();
    warehouseSession();
    writeWarehouseState((draft) => {
      draft.reads[id] = true;
      return draft;
    });
  }

  async markAllNotificationsAsRead() {
    await tick();
    warehouseSession();
    writeWarehouseState((draft) => {
      draft.notifications.forEach((n) => {
        draft.reads[n.id] = true;
      });
      return draft;
    });
  }

  async resetDemo() {
    await tick();
    warehouseSession();
    resetWarehouseState();
  }

  // ============================================================================
  // Operational Modules: Shipments, Returns, Customers, Reports
  // ============================================================================

  async getShipments(filters = {}) {
    await tick();
    warehouseSession();
    const q = String(filters.q ?? "").trim().toLowerCase();
    const status = String(filters.status ?? "").trim();
    return readWarehouseState()
      .shipments.filter((s) => {
        if (!q) return true;
        return `${s.shipmentNumber} ${s.orderId} ${s.pharmacyName} ${s.trackingNumber}`.toLowerCase().includes(q);
      })
      .filter((s) => !status || s.status === status)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async getShipmentById(id) {
    await tick();
    warehouseSession();
    return readWarehouseState().shipments.find((s) => s.id === id || s.shipmentNumber === id) ?? null;
  }

  async getReadyOrdersForShipment() {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const catalogIndex = indexBy(state.catalog, "medicineId");
    const shippedOrderIds = new Set(state.shipments.filter((s) => s.status !== "cancelled").map((s) => s.orderId));
    const readyOrders = scopedOrders().filter((o) => ["ready", "ready_to_ship", "accepted", "preparing"].includes(o.status));
    return readyOrders.map((o) => ({
      ...enrichOrder(o, catalogIndex),
      hasActiveShipment: shippedOrderIds.has(o.orderNumber),
    }));
  }

  async createShipment({ orderId, carrier = "أسطول التوصيل الداخلي", trackingNumber = "", estimatedDelivery = "" }) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const catalogIndex = indexBy(state.catalog, "medicineId");
    const order = scopedOrders().find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!order) throw new Error("طلب الشراء غير موجود.");
    if (!["ready", "ready_to_ship", "accepted", "preparing"].includes(order.status)) {
      throw new Error("لا يمكن إنشاء شحنة إلا لطلب معتمد أو جاهز للشحن.");
    }

    const at = now();
    const shipmentNumber = `WH-SHP-${Date.now().toString().slice(-6)}`;
    const items = order.items.map((item) => {
      const med = catalogIndex.get(item.medicineId);
      const unitPrice = numberValue(item.unitPrice, 50);
      return {
        medicineId: item.medicineId,
        nameAr: med?.nameAr ?? item.medicineId,
        quantity: item.quantity,
        unitPrice,
        lineTotal: numberValue(item.lineTotal, unitPrice * item.quantity),
      };
    });
    const total = items.reduce((sum, i) => sum + i.lineTotal, 0);
    const created = {
      id: shipmentNumber,
      shipmentNumber,
      warehouseId: DEMO_WAREHOUSE_ID,
      orderId: order.orderNumber,
      customerId: "cust-p1",
      pharmacyName: demoPharmacy.name,
      status: "ready_to_ship",
      carrier: requireText(carrier || "أسطول التوصيل الداخلي", "أدخل اسم شركة الشحن."),
      trackingNumber: (trackingNumber || `TRK-${Date.now().toString().slice(-4)}`).trim(),
      createdAt: at,
      estimatedDelivery: estimatedDelivery || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      deliveredAt: null,
      items,
      total,
    };

    writeWarehouseState((draft) => {
      draft.shipments = [created, ...draft.shipments];
      return draft;
    });
    return created;
  }

  async updateShipmentStatus(id, status) {
    await tick();
    warehouseSession();
    const ALLOWED = {
      pending: ["ready_to_ship", "cancelled"],
      ready_to_ship: ["shipped", "cancelled"],
      shipped: ["in_transit", "delivered", "cancelled"],
      in_transit: ["delivered", "cancelled"],
    };
    const state = readWarehouseState();
    const current = state.shipments.find((s) => s.id === id || s.shipmentNumber === id);
    if (!current) throw new Error("الشحنة غير موجودة.");
    const permitted = ALLOWED[current.status] ?? [];
    if (!permitted.includes(status)) {
      throw new Error(`انتقال غير مسموح للشحنة من ${current.status} إلى ${status}.`);
    }

    const at = now();
    let updatedShipment = null;
    writeWarehouseState((draft) => {
      const target = draft.shipments.find((s) => s.id === current.id);
      target.status = status;
      if (status === "delivered") {
        target.deliveredAt = at;
        // Deduct from warehouse reserved_quantity & quantity, and record movement
        for (const item of target.items) {
          const inv = draft.inventory.find((i) => i.medicineId === item.medicineId);
          if (inv) {
            const prevQty = inv.quantity;
            const prevRes = inv.reservedQuantity;
            const deductQty = Math.min(inv.quantity, item.quantity);
            inv.quantity = Math.max(0, inv.quantity - deductQty);
            inv.reservedQuantity = Math.max(0, inv.reservedQuantity - item.quantity);
            inv.updatedAt = at;
            draft.movements.push({
              id: `mv-shp-${target.id}-${item.medicineId}-${Date.now()}`,
              warehouseId: DEMO_WAREHOUSE_ID,
              medicineId: item.medicineId,
              type: "sale",
              delta: -deductQty,
              quantity: item.quantity,
              previousQuantity: prevQty,
              newQuantity: inv.quantity,
              previousReserved: prevRes,
              newReserved: inv.reservedQuantity,
              reason: `تسليم الشحنة ${target.shipmentNumber} إلى ${target.pharmacyName}`,
              at,
              user: draft.profile.contactPerson,
              demo: true,
            });
          }
        }
        draft.pharmacyDeliveries = [
          {
            id: `del-${Date.now()}`,
            shipmentId: target.id,
            pharmacyName: target.pharmacyName,
            items: target.items,
            at,
          },
          ...(draft.pharmacyDeliveries ?? []),
        ].slice(0, 50);
      }
      updatedShipment = { ...target };
      return draft;
    });

    // Mirror delivered items into pharmacy_inventory (simulated pharmacist store)
    if (status === "delivered") {
      try {
        writePharmacistState((phDraft) => {
          if (!Array.isArray(phDraft.inventory)) phDraft.inventory = [];
          if (!Array.isArray(phDraft.stockMovements)) phDraft.stockMovements = [];
          for (const item of current.items) {
            const existing = phDraft.inventory.find((i) => i.medicineId === item.medicineId);
            if (existing) {
              const prev = existing.quantity;
              existing.quantity += item.quantity;
              existing.updatedAt = at;
              phDraft.stockMovements = [
                {
                  id: `mov-wh-${Date.now()}-${item.medicineId}`,
                  medicineId: item.medicineId,
                  medicineNameAr: item.nameAr,
                  type: "add",
                  quantity: item.quantity,
                  previousQty: prev,
                  newQty: existing.quantity,
                  note: `استلام شحنة المخزن ${current.shipmentNumber}`,
                  createdAt: at,
                },
                ...phDraft.stockMovements,
              ].slice(0, 60);
            }
          }
          phDraft.notifications = [
            {
              id: `N-SHP-${current.id}-${Date.now()}`,
              type: "shipment_delivered",
              title: `تم تسليم الشحنة ${current.shipmentNumber}`,
              body: `تم تسليم الشحنة وإضافة الكميات إلى مخزون الصيدلية (محاكاة).`,
              createdAt: at,
              read: false,
            },
            ...phDraft.notifications,
          ];
          return phDraft;
        });
      } catch {
        /* pharmacist mirror optional if storage unavailable */
      }
    }

    return updatedShipment;
  }

  // Returns -------------------------------------------------------------------

  async getReturns(filters = {}) {
    await tick();
    warehouseSession();
    const q = String(filters.q ?? "").trim().toLowerCase();
    const status = String(filters.status ?? "").trim();
    return readWarehouseState()
      .returns.filter((r) => {
        if (!q) return true;
        return `${r.returnNumber} ${r.shipmentNumber} ${r.pharmacyName} ${r.reason}`.toLowerCase().includes(q);
      })
      .filter((r) => !status || r.status === status)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async getReturnById(id) {
    await tick();
    warehouseSession();
    return readWarehouseState().returns.find((r) => r.id === id || r.returnNumber === id) ?? null;
  }

  async approveReturn(id) {
    await tick();
    warehouseSession();
    let updated = null;
    writeWarehouseState((draft) => {
      const target = draft.returns.find((r) => r.id === id || r.returnNumber === id);
      if (!target) throw new Error("طلب المرتجع غير موجود.");
      if (target.status !== "pending") throw new Error("يمكن اعتماد الطلبات المعلقة فقط.");
      target.status = "approved";
      updated = { ...target };
      return draft;
    });
    return updated;
  }

  async rejectReturn(id, reason) {
    await tick();
    warehouseSession();
    const cleanReason = requireText(reason, "أدخل سبب الرفض.");
    let updated = null;
    writeWarehouseState((draft) => {
      const target = draft.returns.find((r) => r.id === id || r.returnNumber === id);
      if (!target) throw new Error("طلب المرتجع غير موجود.");
      if (target.status !== "pending") throw new Error("يمكن رفض الطلبات المعلقة فقط.");
      target.status = "rejected";
      target.rejectionReason = cleanReason;
      updated = { ...target };
      return draft;
    });
    return updated;
  }

  async receiveReturn(id) {
    await tick();
    warehouseSession();
    const at = now();
    let updated = null;
    writeWarehouseState((draft) => {
      const target = draft.returns.find((r) => r.id === id || r.returnNumber === id);
      if (!target) throw new Error("طلب المرتجع غير موجود.");
      if (target.status !== "approved") throw new Error("يجب اعتماد المرتجع قبل تأكيد استلامه.");
      target.status = "received";
      target.receivedAt = at;
      for (const item of target.items) {
        const inv = draft.inventory.find((i) => i.medicineId === item.medicineId);
        if (inv) {
          const prevQty = inv.quantity;
          inv.quantity += item.quantity;
          inv.updatedAt = at;
          draft.movements.push({
            id: `mv-ret-${target.id}-${item.medicineId}-${Date.now()}`,
            warehouseId: DEMO_WAREHOUSE_ID,
            medicineId: item.medicineId,
            type: "return_in",
            delta: item.quantity,
            quantity: item.quantity,
            previousQuantity: prevQty,
            newQuantity: inv.quantity,
            previousReserved: inv.reservedQuantity,
            newReserved: inv.reservedQuantity,
            reason: `استلام مرتجع ${target.returnNumber} من ${target.pharmacyName}`,
            at,
            user: draft.profile.contactPerson,
            demo: true,
          });
        }
      }
      updated = { ...target };
      return draft;
    });
    return updated;
  }

  // Customers -----------------------------------------------------------------

  async getCustomers(filters = {}) {
    await tick();
    warehouseSession();
    const q = String(filters.q ?? "").trim().toLowerCase();
    const status = String(filters.status ?? "").trim();
    const city = String(filters.city ?? "").trim();
    return readWarehouseState()
      .customers.filter((c) => {
        if (!q) return true;
        return `${c.name} ${c.city} ${c.phone} ${c.tier}`.toLowerCase().includes(q);
      })
      .filter((c) => !status || c.status === status)
      .filter((c) => !city || c.city === city)
      .sort((a, b) => b.totalPurchases - a.totalPurchases);
  }

  async getCustomerById(id) {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const customer = state.customers.find((c) => c.id === id || c.pharmacyId === id);
    if (!customer) return null;
    const liveOrders =
      customer.pharmacyId === demoPharmacy.id
        ? scopedOrders().map((o) => ({
            id: o.id,
            orderNumber: o.orderNumber,
            status: o.status,
            total: o.total,
            createdAt: o.createdAt,
            itemsCount: o.items.length,
          }))
        : [];
    const mergedOrders = [...liveOrders, ...(customer.recentOrders ?? [])].slice(0, 10);
    return { ...customer, recentOrders: mergedOrders };
  }

  async updateCustomerCredit(id, creditLimit) {
    await tick();
    warehouseSession();
    const limit = Number(creditLimit);
    if (!Number.isFinite(limit) || limit < 0) throw new Error("أدخل حد ائتمان صحيحًا (٠ فأكثر).");
    let updated = null;
    writeWarehouseState((draft) => {
      const target = draft.customers.find((c) => c.id === id);
      if (!target) throw new Error("العميل غير موجود.");
      target.creditLimit = round2(limit);
      updated = { ...target };
      return draft;
    });
    return updated;
  }

  async updateCustomerTier(id, tier) {
    await tick();
    warehouseSession();
    if (!["A", "B", "C"].includes(tier)) throw new Error("التصنيف يجب أن يكون A أو B أو C.");
    let updated = null;
    writeWarehouseState((draft) => {
      const target = draft.customers.find((c) => c.id === id);
      if (!target) throw new Error("العميل غير موجود.");
      target.tier = tier;
      updated = { ...target };
      return draft;
    });
    return updated;
  }

  async toggleCustomerStatus(id) {
    await tick();
    warehouseSession();
    let updated = null;
    writeWarehouseState((draft) => {
      const target = draft.customers.find((c) => c.id === id);
      if (!target) throw new Error("العميل غير موجود.");
      target.status = target.status === "active" ? "suspended" : "active";
      updated = { ...target };
      return draft;
    });
    return updated;
  }

  // Reports -------------------------------------------------------------------

  async getReports() {
    await tick();
    warehouseSession();
    const state = readWarehouseState();
    const orders = scopedOrders();
    const activeOrders = orders.filter((o) => !["rejected", "cancelled"].includes(o.status));
    const ordersSales = activeOrders.reduce((sum, o) => sum + numberValue(o.total), 0);
    const customersSales = state.customers.reduce((sum, c) => sum + numberValue(c.totalPurchases), 0);
    const totalSales = round2(ordersSales + customersSales);
    const ordersCount = orders.length + state.customers.reduce((s, c) => s + numberValue(c.ordersCount), 0);
    const customersCount = state.customers.length;
    const averageOrderValue = ordersCount > 0 ? round2(totalSales / ordersCount) : 0;

    const monthLabels = {
      "2026-09": "سبتمبر ٢٠٢٦",
      "2026-10": "أكتوبر ٢٠٢٦",
      "2026-11": "نوفمبر ٢٠٢٦",
      "2026-12": "ديسمبر ٢٠٢٦",
    };
    const monthlyMap = new Map([
      ["2026-09", { monthKey: "2026-09", monthLabel: monthLabels["2026-09"], ordersCount: 24, shipmentsCount: 22, totalSales: 96400 }],
      ["2026-10", { monthKey: "2026-10", monthLabel: monthLabels["2026-10"], ordersCount: 29, shipmentsCount: 27, totalSales: 118500 }],
      ["2026-11", { monthKey: "2026-11", monthLabel: monthLabels["2026-11"], ordersCount: 21, shipmentsCount: 19, totalSales: 84200 }],
    ]);
    for (const o of activeOrders) {
      const key = String(o.createdAt || "").slice(0, 7) || "2026-12";
      const row = monthlyMap.get(key) ?? {
        monthKey: key,
        monthLabel: monthLabels[key] ?? key,
        ordersCount: 0,
        shipmentsCount: 0,
        totalSales: 0,
      };
      row.ordersCount += 1;
      row.shipmentsCount += ["ready", "completed"].includes(o.status) ? 1 : 0;
      row.totalSales = round2(row.totalSales + numberValue(o.total));
      monthlyMap.set(key, row);
    }
    const monthlySales = [...monthlyMap.values()].sort((a, b) => a.monthKey.localeCompare(b.monthKey));

    const movementTotals = new Map();
    for (const mv of state.movements) {
      movementTotals.set(mv.medicineId, (movementTotals.get(mv.medicineId) ?? 0) + Math.abs(numberValue(mv.quantity)));
    }
    const catalogIndex = indexBy(state.catalog, "medicineId");
    const topInventory = state.inventory
      .map((inv) => {
        const med = catalogIndex.get(inv.medicineId);
        const movedUnits = movementTotals.get(inv.medicineId) ?? 0;
        const available = inv.quantity - inv.reservedQuantity;
        return {
          medicineId: inv.medicineId,
          nameAr: med?.nameAr ?? inv.medicineId,
          form: med?.form ?? "—",
          quantity: inv.quantity,
          availableQuantity: available,
          basePrice: inv.basePrice,
          stockValue: round2(inv.quantity * inv.basePrice),
          movedUnits,
        };
      })
      .sort((a, b) => b.movedUnits - a.movedUnits || b.stockValue - a.stockValue)
      .slice(0, 10);

    const topCustomers = state.customers
      .slice()
      .sort((a, b) => b.totalPurchases - a.totalPurchases)
      .slice(0, 10)
      .map((c) => ({
        id: c.id,
        name: c.name,
        city: c.city,
        tier: c.tier,
        ordersCount: c.ordersCount,
        totalPurchases: c.totalPurchases,
        status: c.status,
      }));

    const returnGroups = ["pending", "approved", "rejected", "received"].map((status) => {
      const matched = state.returns.filter((r) => r.status === status);
      return {
        status,
        count: matched.length,
        totalUnits: matched.reduce((s, r) => s + r.items.reduce((is, i) => is + i.quantity, 0), 0),
        totalValue: round2(matched.reduce((s, r) => s + numberValue(r.totalValue), 0)),
      };
    });

    return {
      summary: { totalSales, ordersCount, customersCount, averageOrderValue },
      monthlySales,
      topInventory,
      topCustomers,
      returnsSummary: returnGroups,
    };
  }
}

let warehouseMockSingleton = null;
export function getMockWarehouseService() {
  if (!warehouseMockSingleton) warehouseMockSingleton = new MockWarehouseService();
  return warehouseMockSingleton;
}
