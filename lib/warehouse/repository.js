/**
 * LocalStorage adapter for the warehouse demo. UI code never imports this file.
 * Namespace: maros-warehouse-v2 (distinct from the legacy, unused
 * maros-warehouse-*-v1 keys and from every pharmacist/patient namespace).
 */
import {
  WAREHOUSE_STORAGE_KEY,
  warehouseProfileSeed,
  warehouseSettingsSeed,
  warehouseCatalogSeed,
  warehouseInventorySeed,
  warehouseOffersSeed,
  warehouseMovementsSeed,
  warehouseNotificationsSeed,
} from "./mock-data";
import {
  warehouseShipmentsSeed,
  warehouseReturnsSeed,
  warehouseCustomersSeed,
} from "./mock-data/operations";

export { WAREHOUSE_STORAGE_KEY };

const clone = (value) => JSON.parse(JSON.stringify(value));

function defaultState() {
  return {
    version: 2,
    seededAt: new Date().toISOString(),
    profile: clone(warehouseProfileSeed),
    settings: clone(warehouseSettingsSeed),
    catalog: clone(warehouseCatalogSeed),
    inventory: clone(warehouseInventorySeed),
    offers: clone(warehouseOffersSeed),
    movements: clone(warehouseMovementsSeed),
    notifications: clone(warehouseNotificationsSeed),
    reads: {},
    shipments: clone(warehouseShipmentsSeed),
    returns: clone(warehouseReturnsSeed),
    customers: clone(warehouseCustomersSeed),
    pharmacyDeliveries: [],
  };
}

function sanitize(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== "object") return base;
  return {
    version: 2,
    seededAt: typeof raw.seededAt === "string" ? raw.seededAt : base.seededAt,
    profile: { ...base.profile, ...(raw.profile && typeof raw.profile === "object" ? raw.profile : {}) },
    settings: { ...base.settings, ...(raw.settings && typeof raw.settings === "object" ? raw.settings : {}) },
    catalog: Array.isArray(raw.catalog) ? raw.catalog : base.catalog,
    inventory: Array.isArray(raw.inventory) ? raw.inventory : base.inventory,
    offers: Array.isArray(raw.offers) ? raw.offers : base.offers,
    movements: Array.isArray(raw.movements) ? raw.movements : base.movements,
    notifications: Array.isArray(raw.notifications) ? raw.notifications : base.notifications,
    reads: raw.reads && typeof raw.reads === "object" ? raw.reads : {},
    shipments: Array.isArray(raw.shipments) && raw.shipments.length > 0 ? raw.shipments : base.shipments,
    returns: Array.isArray(raw.returns) ? raw.returns : base.returns,
    customers: Array.isArray(raw.customers) && raw.customers.length > 0 ? raw.customers : base.customers,
    pharmacyDeliveries: Array.isArray(raw.pharmacyDeliveries) ? raw.pharmacyDeliveries : base.pharmacyDeliveries,
  };
}

export function readWarehouseState() {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = window.localStorage.getItem(WAREHOUSE_STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : defaultState();
  } catch {
    return defaultState();
  }
}

export function writeWarehouseState(mutator) {
  const current = readWarehouseState();
  const draft = clone(current);
  const result = mutator(draft);
  const next = result === undefined ? draft : result;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(WAREHOUSE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* keep in-memory state for this render */
    }
  }
  return clone(next);
}

export function resetWarehouseState() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(WAREHOUSE_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
  return defaultState();
}
