/**
 * Local persistence adapter used ONLY by MockPharmacistService.
 * This is an implementation detail: the UI never reads localStorage directly.
 * Replacing it with an HTTP service requires no page-component changes.
 */
import { orders as seedOrders } from "../mock-data/orders";
import { notifications as seedNotifications } from "../mock-data/notifications";
import { pharmacy as seedProfile } from "../mock-data/pharmacy";
import {
  seedInventory,
  seedStockMovements,
  seedSuppliers,
  seedPharmacyOffers,
  seedShipments,
  seedReturns,
} from "../mock-data/operations";

export const PHARMACIST_STORAGE_KEY = "maros-pharmacist-v1";

const clone = (value) => JSON.parse(JSON.stringify(value));

function defaultState() {
  return {
    session: null,
    cart: { warehouseId: null, items: [] },
    profile: clone(seedProfile),
    orders: clone(seedOrders),
    notifications: clone(seedNotifications),
    reads: {},
    recentSearches: [],
    inventory: clone(seedInventory),
    stockMovements: clone(seedStockMovements),
    suppliers: clone(seedSuppliers),
    pharmacyOffers: clone(seedPharmacyOffers),
    shipments: clone(seedShipments),
    returns: clone(seedReturns),
  };
}

function sanitize(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== "object") return base;
  return {
    session:
      raw.session && typeof raw.session.email === "string" && raw.session.role === "pharmacist"
        ? raw.session
        : null,
    cart: {
      warehouseId: typeof raw.cart?.warehouseId === "string" ? raw.cart.warehouseId : null,
      items: Array.isArray(raw.cart?.items)
        ? raw.cart.items
            .filter((i) => i && typeof i.offerId === "string" && Number.isInteger(i.quantity) && i.quantity > 0)
            .map((i) => ({ offerId: i.offerId, quantity: i.quantity }))
        : [],
    },
    profile: { ...base.profile, ...(raw.profile && typeof raw.profile === "object" ? raw.profile : {}) },
    orders: Array.isArray(raw.orders) && raw.orders.length > 0 ? clone(raw.orders) : base.orders,
    notifications: Array.isArray(raw.notifications) ? clone(raw.notifications) : base.notifications,
    reads: raw.reads && typeof raw.reads === "object" ? raw.reads : {},
    recentSearches: Array.isArray(raw.recentSearches)
      ? raw.recentSearches.filter((q) => typeof q === "string").slice(0, 8)
      : [],
    inventory: Array.isArray(raw.inventory) ? clone(raw.inventory) : base.inventory,
    stockMovements: Array.isArray(raw.stockMovements) ? clone(raw.stockMovements) : base.stockMovements,
    suppliers: Array.isArray(raw.suppliers) && raw.suppliers.length > 0 ? clone(raw.suppliers) : base.suppliers,
    pharmacyOffers: Array.isArray(raw.pharmacyOffers) ? clone(raw.pharmacyOffers) : base.pharmacyOffers,
    shipments: Array.isArray(raw.shipments) && raw.shipments.length > 0 ? clone(raw.shipments) : base.shipments,
    returns: Array.isArray(raw.returns) ? clone(raw.returns) : base.returns,
  };
}

export function readState() {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = window.localStorage.getItem(PHARMACIST_STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : defaultState();
  } catch {
    return defaultState();
  }
}

export function writeState(mutator) {
  const current = readState();
  const draft = clone(current);
  const result = mutator(draft);
  const next = result === undefined ? draft : result;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(PHARMACIST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable — in-memory state still works for this render */
    }
  }
  return clone(next);
}

export function resetState() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(PHARMACIST_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
  return defaultState();
}
