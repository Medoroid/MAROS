/**
 * LocalStorage adapter for admin configuration only. Order data remains in its
 * authoritative repositories and is never copied or mutated here.
 */
import {
  ADMIN_STORAGE_KEY,
  adminUsersSeed,
  adminPharmaciesSeed,
  adminWarehousesSeed,
  adminCategoriesSeed,
  adminActivitySeed,
  adminNotificationsSeed,
  adminSettingsSeed,
  adminRolesSeed,
  adminPlatformOffersSeed,
  adminPlatformSettingsExtension,
} from "./mock-data";

const clone = (v) => JSON.parse(JSON.stringify(v));

function defaultState() {
  return {
    version: 1,
    seededAt: new Date().toISOString(),
    users: clone(adminUsersSeed),
    pharmacies: clone(adminPharmaciesSeed),
    warehouses: clone(adminWarehousesSeed),
    categories: clone(adminCategoriesSeed),
    roles: clone(adminRolesSeed),
    platformOffers: clone(adminPlatformOffersSeed),
    activity: clone(adminActivitySeed),
    notifications: clone(adminNotificationsSeed),
    settings: { ...clone(adminSettingsSeed), ...clone(adminPlatformSettingsExtension) },
    reads: {},
  };
}

function sanitize(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== "object") return base;
  return {
    version: 1,
    seededAt: typeof raw.seededAt === "string" ? raw.seededAt : base.seededAt,
    users: Array.isArray(raw.users) ? raw.users : base.users,
    pharmacies: Array.isArray(raw.pharmacies) ? raw.pharmacies : base.pharmacies,
    warehouses: Array.isArray(raw.warehouses) ? raw.warehouses : base.warehouses,
    categories: Array.isArray(raw.categories) ? raw.categories : base.categories,
    roles: Array.isArray(raw.roles) ? raw.roles : base.roles,
    platformOffers: Array.isArray(raw.platformOffers) ? raw.platformOffers : base.platformOffers,
    activity: Array.isArray(raw.activity) ? raw.activity : base.activity,
    notifications: Array.isArray(raw.notifications) ? raw.notifications : base.notifications,
    settings: { ...base.settings, ...(raw.settings && typeof raw.settings === "object" ? raw.settings : {}) },
    reads: raw.reads && typeof raw.reads === "object" ? raw.reads : {},
  };
}

export function readAdminState() {
  if (typeof window === "undefined") return defaultState();
  try {
    const raw = window.localStorage.getItem(ADMIN_STORAGE_KEY);
    return raw ? sanitize(JSON.parse(raw)) : defaultState();
  } catch {
    return defaultState();
  }
}

export function writeAdminState(mutator) {
  const draft = clone(readAdminState());
  const result = mutator(draft);
  const next = result === undefined ? draft : result;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }
  return clone(next);
}

export function resetAdminState() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(ADMIN_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }
  return defaultState();
}

export { ADMIN_STORAGE_KEY };
