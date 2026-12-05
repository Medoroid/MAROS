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
}

export const demoSeedCounts = {
  medicines: medicines.length,
  warehouses: warehouses.length,
  offers: offers.length,
  orders: seedOrders.length,
};
