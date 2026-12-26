/**
 * Active demo provider. All data comes from lib/pharmacist/mock-data and all
 * mutations are persisted through the repository adapter (localStorage).
 * Every method is async so a future HTTP provider is a drop-in replacement.
 */
import {
  medicines,
  warehouses,
  offers,
  orders as seedOrders,
  DEMO_CREDENTIALS,
  pharmacy as seedProfile,
} from "../mock-data/index";
import { getMedicine } from "../mock-data/medicines";
import { getWarehouse } from "../mock-data/warehouses";
import { getOffer } from "../mock-data/offers";
import { computeInventoryStatus } from "../mock-data/operations";
import { readState, writeState } from "../repositories/pharmacist-repository";
import { calculateTotals, effectivePrice } from "../utils/pricing";
import { canCancel, isTransitionAllowed, STATUS_LABEL, STATUS_NOTE } from "../utils/order-status";
import { validateCartItem, validateCreateOrder, validateProfile } from "../utils/validation";

/** Small, fixed delay so loading skeletons are observable in the demo. */
const tick = () => new Promise((resolve) => setTimeout(resolve, 40));

function enriched(offer) {
  return {
    ...offer,
    medicine: getMedicine(offer.medicineId),
    warehouse: getWarehouse(offer.warehouseId),
    effectivePrice: effectivePrice(offer),
  };
}

function enrichedOrder(order) {
  if (!order) return null;
  return {
    ...order,
    warehouse: getWarehouse(order.warehouseId),
    items: order.items.map((item) => ({ ...item, medicine: getMedicine(item.medicineId) })),
  };
}

function withReads() {
  const state = readState();
  return state.notifications
    .map((n) => ({ ...n, read: Boolean(state.reads[n.id]) || Boolean(n.read) }))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function requireText(value, message) {
  if (typeof value !== "string" || !value.trim()) throw new Error(message);
  return value.trim();
}

export class MockPharmacistService {
  async getSession() {
    await tick();
    return readState().session;
  }

  async login(email, password) {
    await tick();
    const mail = requireText(email, "اكتب البريد الإلكتروني.").toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) throw new Error("اكتب بريدًا إلكترونيًا صحيحًا.");
    if (password !== DEMO_CREDENTIALS.password) throw new Error("كلمة السر التجريبية غير صحيحة.");
    if (mail !== DEMO_CREDENTIALS.email) throw new Error("هذا الحساب التجريبي غير موجود.");
    return writeState((draft) => {
      draft.session = { email: DEMO_CREDENTIALS.email, name: seedProfile.pharmacistName, role: "pharmacist" };
      return draft;
    }).session;
  }

  async logout() {
    await tick();
    writeState((draft) => {
      draft.session = null;
    });
  }

  async getDashboard() {
    await tick();
    const state = readState();
    const all = state.orders;
    const recentOrders = [...all]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 4)
      .map(enrichedOrder);
    const recommendedOffers = offers
      .filter((o) => o.availability === "in_stock" && o.discountPercentage)
      .sort((a, b) => effectivePrice(a) - effectivePrice(b))
      .slice(0, 3)
      .map(enriched);
    return {
      metrics: {
        totalOrders: all.length,
        pendingOrders: all.filter((o) => o.status === "pending").length,
        acceptedOrders: all.filter((o) => o.status === "accepted").length,
        rejectedOrders: all.filter((o) => o.status === "rejected").length,
        warehouseMedicines: medicines.length,
        warehouses: warehouses.filter((w) => w.isActive).length,
      },
      recentOrders,
      recentSearches: state.recentSearches,
      recommendedOffers,
      awaitingOrders: all
        .filter((o) => ["pending", "under_review"].includes(o.status))
        .slice(0, 3)
        .map(enrichedOrder),
      notifications: withReads().slice(0, 4),
    };
  }

  async getFilterOptions() {
    await tick();
    const { categories, dosageForms } = await import("../mock-data/index");
    return {
      categories,
      dosageForms,
      warehouses: warehouses.map((w) => ({ id: w.id, nameAr: w.nameAr, isActive: w.isActive })),
    };
  }

  async searchMedicines(filters = {}) {
    await tick();
    const q = (filters.q ?? "").trim().toLowerCase();
    const { category, form, warehouseId, priceMin, priceMax, availability, requiresPrescription, sort } = filters;

    const result = medicines
      .filter((m) => {
        if (!q) return true;
        return [m.name, m.nameAr, m.activeIngredient, m.strength, m.id]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .filter((m) => !category || m.category === category)
      .filter((m) => !form || m.form === form)
      .filter((m) =>
        requiresPrescription === undefined || requiresPrescription === "" ? true : m.requiresPrescription === requiresPrescription,
      )
      .map((medicine) => {
        let scoped = offers.filter((o) => o.medicineId === medicine.id);
        if (warehouseId) scoped = scoped.filter((o) => o.warehouseId === warehouseId);
        if (availability) scoped = scoped.filter((o) => o.availability === availability);
        if (priceMin !== "" && priceMin !== undefined && Number(priceMin) > 0)
          scoped = scoped.filter((o) => effectivePrice(o) >= Number(priceMin));
        if (priceMax !== "" && priceMax !== undefined && Number(priceMax) > 0)
          scoped = scoped.filter((o) => effectivePrice(o) <= Number(priceMax));
        const mapped = scoped.map(enriched);
        const available = mapped.filter((o) => o.availableQuantity > 0 && o.warehouse?.isActive !== false);
        return {
          ...medicine,
          offers: mapped,
          bestPrice: available.length ? Math.min(...available.map((o) => o.effectivePrice)) : 0,
          bestDiscount: mapped.length ? Math.max(0, ...mapped.map((o) => o.discountPercentage ?? 0)) : 0,
          maxQuantity: mapped.reduce((max, o) => Math.max(max, o.availableQuantity), 0),
          anyAvailable: available.length > 0,
        };
      })
      .filter((m) => !availability || m.offers.length > 0);

    const sorters = {
      price: (a, b) => (a.bestPrice || Infinity) - (b.bestPrice || Infinity),
      discount: (a, b) => b.bestDiscount - a.bestDiscount,
      quantity: (a, b) => b.maxQuantity - a.maxQuantity,
      name: (a, b) => a.nameAr.localeCompare(b.nameAr, "ar"),
    };
    return result.sort(sorters[sort] ?? sorters.name);
  }

  async getMedicineDetails(id) {
    await tick();
    const medicine = getMedicine(id);
    if (!medicine) return null;
    const list = offers
      .filter((o) => o.medicineId === id)
      .map(enriched)
      .sort((a, b) => a.effectivePrice - b.effectivePrice);
    return { medicine, offers: list };
  }

  async getWarehouseOffers(medicineId) {
    await tick();
    return offers.filter((o) => o.medicineId === medicineId).map(enriched);
  }

  async getWarehouses(filters = {}) {
    await tick();
    const q = (filters.q ?? "").trim().toLowerCase();
    return warehouses
      .filter((w) => !q || `${w.name} ${w.nameAr} ${w.area} ${w.address}`.toLowerCase().includes(q))
      .filter((w) => (filters.area ? w.area === filters.area : true))
      .filter((w) => (filters.isActive === undefined || filters.isActive === "" ? true : w.isActive === filters.isActive))
      .map((w) => ({
        ...w,
        medicineCount: offers.filter((o) => o.warehouseId === w.id).length,
        availableOffers: offers.filter((o) => o.warehouseId === w.id && o.availability !== "out_of_stock").length,
      }));
  }

  async getWarehouseDetails(id) {
    await tick();
    const warehouse = getWarehouse(id);
    if (!warehouse) return null;
    const list = offers.filter((o) => o.warehouseId === id).map(enriched);
    return { warehouse, offers: list, medicineCount: new Set(list.map((o) => o.medicineId)).size };
  }

  async getOrders(filters = {}) {
    await tick();
    const q = (filters.q ?? "").trim().toLowerCase();
    return readState()
      .orders.filter((o) => !q || o.orderNumber.toLowerCase().includes(q))
      .filter((o) => !filters.warehouseId || o.warehouseId === filters.warehouseId)
      .filter((o) => !filters.status || o.status === filters.status)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .map(enrichedOrder);
  }

  async getOrderById(id) {
    await tick();
    return enrichedOrder(readState().orders.find((o) => o.id === id || o.orderNumber === id) ?? null);
  }

  async getCart() {
    await tick();
    const cart = readState().cart;
    const rows = cart.items
      .map((item) => {
        const offer = getOffer(item.offerId);
        return offer
          ? {
              offer: enriched(offer),
              quantity: item.quantity,
              line: calculateTotals([{ offer, quantity: item.quantity }]).lines[0],
            }
          : null;
      })
      .filter(Boolean);
    const totals = calculateTotals(rows);
    return { warehouseId: cart.warehouseId, rows, ...totals };
  }

  async addToCart(offerId, quantity = 1) {
    await tick();
    const offer = getOffer(offerId);
    const check = validateCartItem(offer, quantity);
    if (!check.ok) throw new Error(check.error);
    return writeState((draft) => {
      const other = draft.cart.items.find((i) => getOffer(i.offerId)?.warehouseId !== offer.warehouseId);
      if (other) throw new Error("السلة مرتبطة بمخزن آخر. أفرغ السلة أولًا قبل إضافة عرض من مخزن مختلف.");
      const existing = draft.cart.items.find((i) => i.offerId === offerId);
      const target = (existing?.quantity ?? 0) + quantity;
      const qc = validateCartItem(offer, target);
      if (!qc.ok) throw new Error(qc.error);
      draft.cart.warehouseId = offer.warehouseId;
      if (existing) existing.quantity = target;
      else draft.cart.items.push({ offerId, quantity });
      return draft;
    }).cart;
  }

  async updateCartItem(offerId, quantity) {
    await tick();
    const offer = getOffer(offerId);
    const check = validateCartItem(offer, quantity);
    if (!check.ok) throw new Error(check.error);
    return writeState((draft) => {
      draft.cart.items = draft.cart.items.map((i) => (i.offerId === offerId ? { ...i, quantity } : i));
      if (draft.cart.items.length === 0) draft.cart.warehouseId = null;
      return draft;
    }).cart;
  }

  async removeCartItem(offerId) {
    await tick();
    return writeState((draft) => {
      draft.cart.items = draft.cart.items.filter((i) => i.offerId !== offerId);
      if (draft.cart.items.length === 0) draft.cart.warehouseId = null;
      return draft;
    }).cart;
  }

  async clearCart() {
    await tick();
    return writeState((draft) => {
      draft.cart = { warehouseId: null, items: [] };
      return draft;
    }).cart;
  }

  async createPurchaseOrder({ items, notes = "" }) {
    await tick();
    const state = readState();
    const warehouseId = state.cart.warehouseId;
    const offersById = Object.fromEntries(offers.map((o) => [o.id, o]));
    const warehousesById = Object.fromEntries(warehouses.map((w) => [w.id, w]));
    const valid = validateCreateOrder({ warehouseId, items }, offersById, warehousesById);
    if (!valid.ok) throw new Error(valid.error);

    const rows = items.map((item) => ({ offer: offersById[item.offerId], quantity: item.quantity }));
    const totals = calculateTotals(rows);
    const at = new Date().toISOString();
    let orderNumber = `PO-${Date.now().toString().slice(-8)}`;
    while (state.orders.some((o) => o.orderNumber === orderNumber)) {
      orderNumber = `PO-${Number(orderNumber.slice(3)) + 1}`;
    }

    const order = {
      id: orderNumber,
      orderNumber,
      pharmacyId: "pharmacy-demo-1",
      warehouseId,
      items: rows.map(({ offer, quantity }) => {
        const line = calculateTotals([{ offer, quantity }]);
        const l = line.lines[0];
        return {
          offerId: offer.id,
          medicineId: offer.medicineId,
          quantity,
          unitPrice: l.unitPrice,
          discount: offer.discountPercentage ?? 0,
          lineTotal: l.lineTotal,
        };
      }),
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      total: totals.total,
      status: "pending",
      notes: String(notes).slice(0, 500),
      createdAt: at,
      updatedAt: at,
      statusHistory: [{ status: "pending", at, note: STATUS_NOTE.pending, demo: true }],
      demo: true,
    };

    writeState((draft) => {
      draft.orders = [order, ...draft.orders];
      draft.cart = { warehouseId: null, items: [] };
      draft.notifications = [
        {
          id: `N-${Date.now()}`,
          type: "order_created",
          title: "تم إنشاء طلب توريد جديد",
          body: `الطلب ${order.orderNumber} بانتظار استلام المخزن (محاكاة).`,
          orderId: order.id,
          createdAt: at,
          read: false,
        },
        ...draft.notifications,
      ];
      return draft;
    });
    return order;
  }

  async updateOrderStatus(id, status) {
    await tick();
    const current = readState().orders.find((o) => o.id === id);
    if (!current) throw new Error("الطلب غير موجود.");
    if (!isTransitionAllowed(current.status, status)) throw new Error("انتقال الحالة غير مسموح به.");
    const at = new Date().toISOString();
    const updated = {
      ...current,
      status,
      updatedAt: at,
      statusHistory: [...current.statusHistory, { status, at, note: STATUS_NOTE[status], demo: true }],
    };
    writeState((draft) => {
      draft.orders = draft.orders.map((o) => (o.id === id ? updated : o));
      draft.notifications = [
        {
          id: `N-${Date.now()}`,
          type: status === "accepted" ? "order_accepted" : status === "rejected" ? "order_rejected" : "status_update",
          title: `تحديث الطلب ${updated.orderNumber}`,
          body: `الحالة الآن: ${STATUS_LABEL[status]} (محاكاة تجريبية).`,
          orderId: id,
          createdAt: at,
          read: false,
        },
        ...draft.notifications,
      ];
      return draft;
    });
    return updated;
  }

  async getProfile() {
    await tick();
    return readState().profile;
  }

  async updateProfile(payload) {
    await tick();
    const valid = validateProfile(payload);
    if (!valid.ok) throw new Error(Object.values(valid.errors)[0]);
    return writeState((draft) => {
      draft.profile = { ...draft.profile, ...payload, isDemo: true };
      return draft;
    }).profile;
  }

  async getNotifications() {
    await tick();
    return withReads();
  }

  async markNotificationAsRead(id) {
    await tick();
    writeState((draft) => {
      draft.reads[id] = true;
      return draft;
    });
  }

  async markAllNotificationsAsRead() {
    await tick();
    writeState((draft) => {
      draft.notifications.forEach((n) => {
        draft.reads[n.id] = true;
      });
      return draft;
    });
  }

  async getRecentSearches() {
    await tick();
    return readState().recentSearches;
  }

  async addRecentSearch(query) {
    await tick();
    const q = String(query ?? "").trim();
    if (!q) return readState().recentSearches;
    return writeState((draft) => {
      draft.recentSearches = [q, ...draft.recentSearches.filter((s) => s !== q)].slice(0, 6);
      return draft;
    }).recentSearches;
  }

  /** Demo-only helpers used by the reset action and the tests. */
  async resetDemo() {
    await tick();
    const { resetState } = await import("../repositories/pharmacist-repository");
    resetState();
  }

  async canCancelOrder(id) {
    const order = readState().orders.find((o) => o.id === id);
    return Boolean(order && canCancel(order.status));
  }

  // ============================================================================
  // Operational Modules: Inventory, Suppliers, Offers, Shipments, Returns, Reports
  // ============================================================================

  async getCatalogMedicines() {
    await tick();
    return medicines;
  }

  async getInventory(filters = {}) {
    await tick();
    const q = (filters.q ?? "").trim().toLowerCase();
    const status = filters.status ?? "";
    return readState()
      .inventory.map((item) => ({
        ...item,
        status: computeInventoryStatus(item.quantity, item.reorderPoint),
      }))
      .filter((item) => {
        if (!q) return true;
        return [item.name, item.nameAr, item.activeIngredient, item.strength, item.medicineId]
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .filter((item) => !status || item.status === status)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }

  async addInventoryItem({ medicineId, quantity, price, reorderPoint = 10, note = "" }) {
    await tick();
    const med = getMedicine(medicineId);
    if (!med) throw new Error("الدواء المختار غير موجود في الكتالوج.");
    const qty = Number(quantity);
    const unitPrice = Number(price);
    const minLevel = Number(reorderPoint);
    if (!Number.isFinite(qty) || qty < 0) throw new Error("أدخل كمية صحيحة (٠ فأكثر).");
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) throw new Error("أدخل سعرًا صحيحًا أكبر من صفر.");
    if (!Number.isFinite(minLevel) || minLevel < 0) throw new Error("حد إعادة الطلب يجب أن يكون ٠ فأكثر.");

    const now = new Date().toISOString();
    let savedItem = null;
    writeState((draft) => {
      const existing = draft.inventory.find((item) => item.medicineId === medicineId);
      if (existing) {
        const previousQty = existing.quantity;
        const newQty = previousQty + qty;
        existing.quantity = newQty;
        existing.price = unitPrice;
        existing.reorderPoint = minLevel;
        existing.status = computeInventoryStatus(newQty, minLevel);
        existing.updatedAt = now;
        savedItem = { ...existing };
        draft.stockMovements = [
          {
            id: `mov-${Date.now()}`,
            medicineId: med.id,
            medicineNameAr: med.nameAr,
            type: "add",
            quantity: qty,
            previousQty,
            newQty,
            note: note.trim() || "إضافة كمية إلى صنف حالي بالمخزون",
            createdAt: now,
          },
          ...draft.stockMovements,
        ].slice(0, 60);
      } else {
        const created = {
          id: `inv-${med.id}-${Date.now().toString().slice(-4)}`,
          medicineId: med.id,
          name: med.name,
          nameAr: med.nameAr,
          activeIngredient: med.activeIngredient,
          strength: med.strength,
          form: med.form,
          category: med.category,
          categoryLabel: med.categoryLabel,
          quantity: qty,
          price: unitPrice,
          reorderPoint: minLevel,
          status: computeInventoryStatus(qty, minLevel),
          updatedAt: now,
        };
        draft.inventory = [created, ...draft.inventory];
        savedItem = created;
        draft.stockMovements = [
          {
            id: `mov-${Date.now()}`,
            medicineId: med.id,
            medicineNameAr: med.nameAr,
            type: "add",
            quantity: qty,
            previousQty: 0,
            newQty: qty,
            note: note.trim() || "إضافة صنف جديد إلى مخزون الصيدلية",
            createdAt: now,
          },
          ...draft.stockMovements,
        ].slice(0, 60);
      }
      return draft;
    });
    return savedItem;
  }

  async updateInventoryItem(id, { quantity, price, reorderPoint, note = "" }) {
    await tick();
    const qty = Number(quantity);
    const unitPrice = Number(price);
    const minLevel = Number(reorderPoint);
    if (!Number.isFinite(qty) || qty < 0) throw new Error("أدخل كمية صحيحة (٠ فأكثر).");
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) throw new Error("أدخل سعرًا صحيحًا أكبر من صفر.");
    if (!Number.isFinite(minLevel) || minLevel < 0) throw new Error("حد إعادة الطلب يجب أن يكون ٠ فأكثر.");

    const now = new Date().toISOString();
    let updatedItem = null;
    writeState((draft) => {
      const target = draft.inventory.find((item) => item.id === id);
      if (!target) throw new Error("العنصر غير موجود في المخزون.");
      const previousQty = target.quantity;
      const diff = qty - previousQty;
      target.quantity = qty;
      target.price = unitPrice;
      target.reorderPoint = minLevel;
      target.status = computeInventoryStatus(qty, minLevel);
      target.updatedAt = now;
      updatedItem = { ...target };

      const type = diff > 0 ? "add" : diff < 0 ? "deduct" : "adjust";
      draft.stockMovements = [
        {
          id: `mov-${Date.now()}`,
          medicineId: target.medicineId,
          medicineNameAr: target.nameAr,
          type,
          quantity: Math.abs(diff),
          previousQty,
          newQty: qty,
          note: note.trim() || (diff === 0 ? "تحديث السعر وحد إعادة الطلب" : "تسوية وتعديل كمية المخزون"),
          createdAt: now,
        },
        ...draft.stockMovements,
      ].slice(0, 60);
      return draft;
    });
    return updatedItem;
  }

  async deleteInventoryItem(id) {
    await tick();
    const now = new Date().toISOString();
    writeState((draft) => {
      const target = draft.inventory.find((item) => item.id === id);
      if (!target) throw new Error("العنصر غير موجود في المخزون.");
      draft.inventory = draft.inventory.filter((item) => item.id !== id);
      if (target.quantity > 0) {
        draft.stockMovements = [
          {
            id: `mov-${Date.now()}`,
            medicineId: target.medicineId,
            medicineNameAr: target.nameAr,
            type: "deduct",
            quantity: target.quantity,
            previousQty: target.quantity,
            newQty: 0,
            note: "حذف الصنف من جدول المخزون",
            createdAt: now,
          },
          ...draft.stockMovements,
        ].slice(0, 60);
      }
      return draft;
    });
  }

  async getStockMovements(limit = 20) {
    await tick();
    return readState()
      .stockMovements.slice()
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit);
  }

  // Suppliers -----------------------------------------------------------------

  async getSuppliers(filters = {}) {
    await tick();
    const q = (filters.q ?? "").trim().toLowerCase();
    const state = readState();
    return state.suppliers
      .filter((s) => {
        if (!q) return true;
        return `${s.nameAr} ${s.name} ${s.city} ${s.paymentTerms}`.toLowerCase().includes(q);
      })
      .filter((s) => (filters.status === "active" ? s.isActive : filters.status === "inactive" ? !s.isActive : true))
      .map((s) => ({
        ...s,
        ordersCount: state.orders.filter((o) => o.warehouseId === s.id).length,
      }));
  }

  async getSupplierById(id) {
    await tick();
    const state = readState();
    const supplier = state.suppliers.find((s) => s.id === id);
    if (!supplier) return null;
    const recentOrders = state.orders
      .filter((o) => o.warehouseId === supplier.id)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 5)
      .map(enrichedOrder);
    return { ...supplier, recentOrders };
  }

  async addSupplier(payload) {
    await tick();
    const nameAr = requireText(payload.nameAr, "أدخل اسم المورد بالعربية.");
    const city = requireText(payload.city, "أدخل المدينة.");
    const paymentTerms = requireText(payload.paymentTerms || "الدفع عند الاستلام", "أدخل شروط الدفع.");
    const rating = Math.min(5, Math.max(1, Number(payload.rating ?? 4.5)));
    const created = {
      id: `sup-${Date.now().toString().slice(-6)}`,
      name: (payload.name || nameAr).trim(),
      nameAr,
      city,
      address: (payload.address || `${city} — المنطقة التجارية`).trim(),
      phone: (payload.phone || "+20 100 000 0099").trim(),
      email: (payload.email || "supplier@demo.example").trim(),
      contactPerson: (payload.contactPerson || "مسؤول المبيعات").trim(),
      paymentTerms,
      rating: Number.isFinite(rating) ? rating : 4.5,
      isActive: payload.isActive !== false,
      notes: (payload.notes || "").trim(),
      createdAt: new Date().toISOString(),
    };
    writeState((draft) => {
      draft.suppliers = [created, ...draft.suppliers];
      return draft;
    });
    return created;
  }

  // Pharmacy Offers -----------------------------------------------------------

  async getOffers(filters = {}) {
    await tick();
    const q = (filters.q ?? "").trim().toLowerCase();
    const state = readState();
    return state.pharmacyOffers
      .map((offer) => {
        const inv = state.inventory.find((i) => i.medicineId === offer.medicineId);
        const med = getMedicine(offer.medicineId);
        return {
          ...offer,
          medicine: med ?? inv ?? null,
          basePrice: inv?.price ?? 0,
        };
      })
      .filter((o) => {
        if (!q) return true;
        return `${o.title} ${o.medicine?.nameAr ?? ""} ${o.medicine?.name ?? ""}`.toLowerCase().includes(q);
      })
      .filter((o) => (filters.status === "active" ? o.isActive : filters.status === "inactive" ? !o.isActive : true))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async createOffer(payload) {
    await tick();
    const title = requireText(payload.title, "أدخل اسم العرض.");
    const medicineId = requireText(payload.medicineId, "اختر الدواء.");
    const discountPercent = Number(payload.discountPercent);
    const minQuantity = Number(payload.minQuantity ?? 1);
    const expiresAt = requireText(payload.expiresAt, "حدد تاريخ الانتهاء.");
    if (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent > 90) {
      throw new Error("نسبة الخصم يجب أن تكون بين ١٪ و٩٠٪.");
    }
    if (!Number.isFinite(minQuantity) || minQuantity < 1) {
      throw new Error("الحد الأدنى للكمية يجب أن يكون ١ فأكثر.");
    }
    const created = {
      id: `ph-off-${Date.now().toString().slice(-6)}`,
      title,
      medicineId,
      discountPercent,
      minQuantity,
      expiresAt,
      usageCount: 0,
      isActive: payload.isActive !== false,
      createdAt: new Date().toISOString(),
    };
    writeState((draft) => {
      draft.pharmacyOffers = [created, ...draft.pharmacyOffers];
      return draft;
    });
    return created;
  }

  async updateOffer(id, payload) {
    await tick();
    const title = requireText(payload.title, "أدخل اسم العرض.");
    const discountPercent = Number(payload.discountPercent);
    const minQuantity = Number(payload.minQuantity ?? 1);
    const expiresAt = requireText(payload.expiresAt, "حدد تاريخ الانتهاء.");
    if (!Number.isFinite(discountPercent) || discountPercent <= 0 || discountPercent > 90) {
      throw new Error("نسبة الخصم يجب أن تكون بين ١٪ و٩٠٪.");
    }
    if (!Number.isFinite(minQuantity) || minQuantity < 1) {
      throw new Error("الحد الأدنى للكمية يجب أن يكون ١ فأكثر.");
    }
    let updated = null;
    writeState((draft) => {
      const target = draft.pharmacyOffers.find((o) => o.id === id);
      if (!target) throw new Error("العرض غير موجود.");
      target.title = title;
      target.medicineId = payload.medicineId || target.medicineId;
      target.discountPercent = discountPercent;
      target.minQuantity = minQuantity;
      target.expiresAt = expiresAt;
      if (payload.isActive !== undefined) target.isActive = Boolean(payload.isActive);
      updated = { ...target };
      return draft;
    });
    return updated;
  }

  async toggleOffer(id) {
    await tick();
    let updated = null;
    writeState((draft) => {
      const target = draft.pharmacyOffers.find((o) => o.id === id);
      if (!target) throw new Error("العرض غير موجود.");
      target.isActive = !target.isActive;
      updated = { ...target };
      return draft;
    });
    return updated;
  }

  async deleteOffer(id) {
    await tick();
    writeState((draft) => {
      draft.pharmacyOffers = draft.pharmacyOffers.filter((o) => o.id !== id);
      return draft;
    });
  }

  // Incoming Shipments --------------------------------------------------------

  async getShipments(filters = {}) {
    await tick();
    const q = (filters.q ?? "").trim().toLowerCase();
    const status = filters.status ?? "";
    return readState()
      .shipments.filter((s) => {
        if (!q) return true;
        return `${s.shipmentNumber} ${s.orderId} ${s.warehouseNameAr}`.toLowerCase().includes(q);
      })
      .filter((s) => !status || s.status === status)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async getShipmentById(id) {
    await tick();
    return readState().shipments.find((s) => s.id === id || s.shipmentNumber === id) ?? null;
  }

  async confirmShipmentReceipt(id) {
    await tick();
    const now = new Date().toISOString();
    let updated = null;
    writeState((draft) => {
      const shipment = draft.shipments.find((s) => s.id === id);
      if (!shipment) throw new Error("الشحنة غير موجودة.");
      if (shipment.status === "delivered") throw new Error("تم تأكيد استلام هذه الشحنة مسبقًا.");
      if (shipment.status === "cancelled") throw new Error("لا يمكن استلام شحنة ملغاة.");

      shipment.status = "delivered";
      shipment.deliveredAt = now;
      updated = { ...shipment };

      shipment.items.forEach((item, idx) => {
        const med = getMedicine(item.medicineId);
        const existing = draft.inventory.find((inv) => inv.medicineId === item.medicineId);
        if (existing) {
          const previousQty = existing.quantity;
          const newQty = previousQty + item.quantity;
          existing.quantity = newQty;
          existing.status = computeInventoryStatus(newQty, existing.reorderPoint);
          existing.updatedAt = now;
          draft.stockMovements = [
            {
              id: `mov-${Date.now()}-${idx}`,
              medicineId: item.medicineId,
              medicineNameAr: item.nameAr || existing.nameAr,
              type: "add",
              quantity: item.quantity,
              previousQty,
              newQty,
              note: `استلام شحنة ${shipment.shipmentNumber}`,
              createdAt: now,
            },
            ...draft.stockMovements,
          ].slice(0, 60);
        } else if (med) {
          draft.inventory = [
            {
              id: `inv-${med.id}-${Date.now().toString().slice(-3)}`,
              medicineId: med.id,
              name: med.name,
              nameAr: med.nameAr,
              activeIngredient: med.activeIngredient,
              strength: med.strength,
              form: med.form,
              category: med.category,
              categoryLabel: med.categoryLabel,
              quantity: item.quantity,
              price: item.unitPrice || 50,
              reorderPoint: 10,
              status: computeInventoryStatus(item.quantity, 10),
              updatedAt: now,
            },
            ...draft.inventory,
          ];
          draft.stockMovements = [
            {
              id: `mov-${Date.now()}-${idx}`,
              medicineId: med.id,
              medicineNameAr: med.nameAr,
              type: "add",
              quantity: item.quantity,
              previousQty: 0,
              newQty: item.quantity,
              note: `استلام شحنة ${shipment.shipmentNumber}`,
              createdAt: now,
            },
            ...draft.stockMovements,
          ].slice(0, 60);
        }
      });

      draft.notifications = [
        {
          id: `N-${Date.now()}`,
          type: "shipment_received",
          title: `تم استلام الشحنة ${shipment.shipmentNumber}`,
          body: `أُضيفت كميات الشحنة (${shipment.items.length} أصناف) إلى مخزون الصيدلية.`,
          createdAt: now,
          read: false,
        },
        ...draft.notifications,
      ];
      return draft;
    });
    return updated;
  }

  // Returns -------------------------------------------------------------------

  async getReturns(filters = {}) {
    await tick();
    const q = (filters.q ?? "").trim().toLowerCase();
    const status = filters.status ?? "";
    return readState()
      .returns.filter((r) => {
        if (!q) return true;
        return `${r.returnNumber} ${r.shipmentNumber} ${r.warehouseNameAr} ${r.reason}`.toLowerCase().includes(q);
      })
      .filter((r) => !status || r.status === status)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  async createReturn({ shipmentId, items, reason }) {
    await tick();
    const cleanReason = requireText(reason, "أدخل سبب المرتجع.");
    if (!Array.isArray(items) || items.length === 0) throw new Error("اختر عنصرًا واحدًا على الأقل للإرجاع.");
    const state = readState();
    const shipment = state.shipments.find((s) => s.id === shipmentId);
    if (!shipment) throw new Error("الشحنة الأصلية غير موجودة.");

    const validItems = items
      .filter((i) => Number(i.quantity) > 0)
      .map((i) => {
        const orig = shipment.items.find((si) => si.medicineId === i.medicineId);
        if (!orig) throw new Error("أحد العناصر المختارة غير موجود في الشحنة.");
        const qty = Number(i.quantity);
        if (qty > orig.quantity) throw new Error(`الكمية المرتجعة لـ ${orig.nameAr} تتجاوز كمية الشحنة.`);
        return {
          medicineId: orig.medicineId,
          nameAr: orig.nameAr,
          quantity: qty,
          unitPrice: orig.unitPrice,
        };
      });
    if (validItems.length === 0) throw new Error("حدد كمية صالحة لعنصر واحد على الأقل.");

    const now = new Date().toISOString();
    const returnNumber = `RET-${Date.now().toString().slice(-6)}`;
    const created = {
      id: returnNumber,
      returnNumber,
      shipmentId: shipment.id,
      shipmentNumber: shipment.shipmentNumber,
      warehouseId: shipment.warehouseId,
      warehouseNameAr: shipment.warehouseNameAr,
      reason: cleanReason,
      status: "pending",
      createdAt: now,
      items: validItems,
    };
    writeState((draft) => {
      draft.returns = [created, ...draft.returns];
      return draft;
    });
    return created;
  }

  async cancelReturn(id) {
    await tick();
    writeState((draft) => {
      const target = draft.returns.find((r) => r.id === id);
      if (!target) throw new Error("طلب المرتجع غير موجود.");
      if (target.status !== "pending") throw new Error("يمكن إلغاء طلبات المرتجع المعلقة فقط.");
      draft.returns = draft.returns.filter((r) => r.id !== id);
      return draft;
    });
  }

  // Reports -------------------------------------------------------------------

  async getReports() {
    await tick();
    const state = readState();
    const activeOrders = state.orders.filter((o) => !["rejected", "cancelled"].includes(o.status));
    const totalPurchases = activeOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const ordersCount = state.orders.length;
    const averageOrderValue = ordersCount > 0 ? Math.round(totalPurchases / ordersCount) : 0;

    // Derive pharmacy sales metrics deterministically from inventory & stock movements
    const inventoryRetailValue = state.inventory.reduce(
      (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.price) || 0),
      0,
    );
    const deductedValue = state.stockMovements
      .filter((m) => m.type === "deduct")
      .reduce((sum, m) => {
        const inv = state.inventory.find((i) => i.medicineId === m.medicineId);
        return sum + m.quantity * (inv?.price ?? 60);
      }, 0);
    const totalSales = Math.round(totalPurchases * 1.24 + deductedValue);

    const monthLabels = {
      "2026-09": "سبتمبر ٢٠٢٦",
      "2026-10": "أكتوبر ٢٠٢٦",
      "2026-11": "نوفمبر ٢٠٢٦",
      "2026-12": "ديسمبر ٢٠٢٦",
    };
    const monthlyPurchasesMap = new Map([
      ["2026-09", { monthKey: "2026-09", monthLabel: monthLabels["2026-09"], ordersCount: 4, itemsCount: 18, total: 3420 }],
      ["2026-10", { monthKey: "2026-10", monthLabel: monthLabels["2026-10"], ordersCount: 6, itemsCount: 27, total: 5180 }],
    ]);
    for (const o of activeOrders) {
      const key = String(o.createdAt || "").slice(0, 7) || "2026-12";
      const existing = monthlyPurchasesMap.get(key) ?? {
        monthKey: key,
        monthLabel: monthLabels[key] ?? key,
        ordersCount: 0,
        itemsCount: 0,
        total: 0,
      };
      existing.ordersCount += 1;
      existing.itemsCount += o.items.reduce((s, i) => s + i.quantity, 0);
      existing.total += Number(o.total) || 0;
      monthlyPurchasesMap.set(key, existing);
    }
    const monthlyPurchases = [...monthlyPurchasesMap.values()].sort((a, b) => a.monthKey.localeCompare(b.monthKey));

    const monthlySales = monthlyPurchases.map((row, idx) => {
      const salesTotal = Math.round(row.total * (1.22 + (idx % 3) * 0.04));
      const prescriptionsCount = Math.max(8, row.ordersCount * 5);
      return {
        monthKey: row.monthKey,
        monthLabel: row.monthLabel,
        prescriptionsCount,
        unitsSold: row.itemsCount * 3,
        totalSales: salesTotal,
        estimatedMargin: salesTotal - row.total,
      };
    });

    const movementScore = new Map();
    for (const m of state.stockMovements) {
      movementScore.set(m.medicineId, (movementScore.get(m.medicineId) ?? 0) + (Number(m.quantity) || 1));
    }
    const topInventory = state.inventory
      .map((item) => {
        const movedUnits = movementScore.get(item.medicineId) ?? 0;
        const stockValue = item.quantity * item.price;
        return {
          id: item.id,
          medicineId: item.medicineId,
          nameAr: item.nameAr,
          form: item.form,
          quantity: item.quantity,
          price: item.price,
          stockValue,
          movedUnits,
          status: computeInventoryStatus(item.quantity, item.reorderPoint),
        };
      })
      .sort((a, b) => b.movedUnits - a.movedUnits || b.stockValue - a.stockValue)
      .slice(0, 10);

    return {
      summary: {
        totalPurchases,
        totalSales,
        ordersCount,
        averageOrderValue,
        inventoryRetailValue,
      },
      monthlyPurchases,
      monthlySales,
      topInventory,
    };
  }
}

let mockSingleton = null;
export function getMockPharmacistService() {
  if (!mockSingleton) mockSingleton = new MockPharmacistService();
  return mockSingleton;
}

export const demoSeedCounts = {
  medicines: medicines.length,
  warehouses: warehouses.length,
  offers: offers.length,
  orders: seedOrders.length,
};
