/**
 * Central RBAC map. API routes and portal layouts both use this module so the
 * navigation and the server-side checks cannot drift apart.
 */
export const PERMISSIONS = [
  "users.read",
  "users.update",
  "pharmacies.approve",
  "warehouses.approve",
  "medicines.manage",
  "orders.read",
  "orders.intervene",
  "supply.read",
  "supply.manage",
  "inventory.manage",
  "offers.manage",
  "returns.manage",
  "reports.read",
  "settings.manage",
  "roles.manage",
  "audit.read",
];

export const ROLE_LABELS = {
  admin: "مدير النظام",
  pharmacist: "صيدلي",
  warehouse: "مخزن أدوية",
  patient: "مريض",
};

export const ROLE_PERMISSIONS = {
  admin: ["*"],
  pharmacist: [
    "orders.read",
    "supply.read",
    "supply.manage",
    "inventory.manage",
    "reports.read",
    "settings.manage",
  ],
  warehouse: [
    "medicines.manage",
    "orders.read",
    "supply.read",
    "supply.manage",
    "inventory.manage",
    "offers.manage",
    "returns.manage",
    "reports.read",
    "settings.manage",
  ],
  patient: ["orders.read", "settings.manage"],
};

export function hasPermission(role, permission) {
  const granted = ROLE_PERMISSIONS[role] ?? [];
  return granted.includes("*") || granted.includes(permission);
}
