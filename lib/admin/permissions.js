/**
 * Conservative demo permission model for the admin portal.
 *
 * The original project did not contain an approved Admin/Super-Admin policy.
 * These codes are therefore an explicit demo assumption documented in
 * docs/ADMIN-ROLE-ASSUMPTIONS.md and docs/ADMIN-PERMISSIONS.md.
 *
 * Monitoring is deliberately separate from execution: admins can inspect
 * supply orders but cannot change their status or warehouse stock.
 */

export const PERMISSIONS = Object.freeze({
  DASHBOARD_VIEW: "dashboard.view",
  USERS_VIEW: "users.view",
  USERS_UPDATE: "users.update",
  USERS_ROLES: "users.roles",
  PHARMACIES_VIEW: "pharmacies.view",
  PHARMACIES_UPDATE: "pharmacies.update",
  PHARMACIES_APPROVE: "pharmacies.approve",
  WAREHOUSES_VIEW: "warehouses.view",
  WAREHOUSES_UPDATE: "warehouses.update",
  WAREHOUSES_APPROVE: "warehouses.approve",
  CATALOG_VIEW: "catalog.view",
  CATALOG_MANAGE: "catalog.manage",
  CATEGORIES_VIEW: "categories.view",
  CATEGORIES_MANAGE: "categories.manage",
  ORDERS_VIEW: "orders.view",
  NOTIFICATIONS_VIEW: "notifications.view",
  ACTIVITY_VIEW: "activity.view",
  ACTIVITY_EXPORT: "activity.export",
  SETTINGS_VIEW: "settings.view",
  SETTINGS_MANAGE: "settings.manage",
  ROLES_VIEW: "roles.view",
  ROLES_MANAGE: "roles.manage",
  PLATFORM_OFFERS_VIEW: "platform.offers.view",
  PLATFORM_OFFERS_MANAGE: "platform.offers.manage",
  ANALYTICS_VIEW: "analytics.view",
});

export const ADMIN_ROLE_LABEL = {
  admin: "مدير منصة",
  super_admin: "مدير المنصة الأعلى",
};

const ADMIN_PERMISSIONS = [
  PERMISSIONS.DASHBOARD_VIEW,
  PERMISSIONS.USERS_VIEW,
  PERMISSIONS.USERS_UPDATE,
  PERMISSIONS.PHARMACIES_VIEW,
  PERMISSIONS.PHARMACIES_UPDATE,
  PERMISSIONS.PHARMACIES_APPROVE,
  PERMISSIONS.WAREHOUSES_VIEW,
  PERMISSIONS.WAREHOUSES_UPDATE,
  PERMISSIONS.WAREHOUSES_APPROVE,
  PERMISSIONS.CATALOG_VIEW,
  PERMISSIONS.CATALOG_MANAGE,
  PERMISSIONS.CATEGORIES_VIEW,
  PERMISSIONS.CATEGORIES_MANAGE,
  PERMISSIONS.ORDERS_VIEW,
  PERMISSIONS.NOTIFICATIONS_VIEW,
  PERMISSIONS.ACTIVITY_VIEW,
  PERMISSIONS.SETTINGS_VIEW,
  PERMISSIONS.ROLES_VIEW,
  PERMISSIONS.PLATFORM_OFFERS_VIEW,
  PERMISSIONS.PLATFORM_OFFERS_MANAGE,
  PERMISSIONS.ANALYTICS_VIEW,
];

const SUPER_ADMIN_PERMISSIONS = [...ADMIN_PERMISSIONS, PERMISSIONS.USERS_ROLES, PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.ACTIVITY_EXPORT, PERMISSIONS.ROLES_MANAGE];

export const ADMIN_ROLE_PERMISSIONS = Object.freeze({
  admin: Object.freeze(ADMIN_PERMISSIONS),
  super_admin: Object.freeze(SUPER_ADMIN_PERMISSIONS),
});

export function hasPermission(adminRole, permission) {
  return Boolean(ADMIN_ROLE_PERMISSIONS[adminRole]?.includes(permission));
}

/** Human explanation for disabled sensitive actions. */
export function permissionDeniedMessage(permission) {
  if (permission === PERMISSIONS.SETTINGS_MANAGE) return "إعدادات المنصة متاحة لمدير المنصة الأعلى فقط.";
  if (permission === PERMISSIONS.ACTIVITY_EXPORT) return "تصدير سجل النشاط متاح لمدير المنصة الأعلى فقط.";
  if (permission === PERMISSIONS.USERS_ROLES) return "تعديل الأدوار متاح لمدير المنصة الأعلى فقط.";
  return "هذه الصلاحية غير ممنوحة لدورك التجريبي الحالي.";
}
