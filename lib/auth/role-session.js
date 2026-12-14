"use client";

/**
 * Role-scoped demo sessions for the warehouse and admin portals.
 *
 * This is NOT production authentication. It isolates the new portals from the
 * general mock auth service and from the pharmacist portal session:
 *   - general auth (patient/legacy)  -> maros-auth-v1
 *   - pharmacist portal              -> maros-pharmacist-v1
 *   - warehouse portal               -> maros-role-session-v1:warehouse
 *   - admin portal                   -> maros-role-session-v1:admin
 *
 * A real backend replaces this module with an HTTP session adapter; pages and
 * guards already consume it through a single async API.
 */

import { demoAccounts } from "@/data/mock";

export const ROLE_SCOPES = Object.freeze({
  WAREHOUSE: "warehouse",
  ADMIN: "admin",
});

export const ROLE_SESSION_PREFIX = "maros-role-session-v1:";
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

/**
 * Demo credentials shown on the login screens. `admin@demo.maro` is the
 * conservative admin role; `superadmin@demo.maro` is an additional demo-only
 * Super Admin account created to demonstrate the permission split. Neither
 * grants real privileges.
 */
export const ROLE_DEMO_ACCOUNTS = {
  warehouse: [
    {
      ...demoAccounts.warehouse,
      title: "مدير المخزن التجريبي",
      description: "مخزن النور — w1 فقط",
    },
  ],
  admin: [
    {
      ...demoAccounts.admin,
      adminRole: "admin",
      title: "مدير منصة (صلاحيات محدودة)",
      description: "إدارة تشغيلية بدون إعدادات المنصة الحساسة",
    },
    {
      email: "superadmin@demo.maro",
      password: "demo1234",
      name: "مدير المنصة الأعلى",
      role: "admin",
      adminRole: "super_admin",
      title: "Super Admin",
      description: "وصول كامل لكل وحدات الإدارة",
    },
  ],
};

const tick = () => new Promise((resolve) => setTimeout(resolve, 60));
const now = () => Date.now();

function storageKey(scope) {
  return `${ROLE_SESSION_PREFIX}${scope}`;
}

function assertScope(scope) {
  if (scope !== ROLE_SCOPES.WAREHOUSE && scope !== ROLE_SCOPES.ADMIN) {
    throw new Error("نطاق الجلسة غير معروف.");
  }
}

function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function toSession(scope, account) {
  const base = {
    email: account.email,
    name: account.name,
    role: scope,
    demo: true,
    loggedInAt: new Date().toISOString(),
  };
  if (scope === ROLE_SCOPES.WAREHOUSE) {
    return { ...base, warehouseId: account.warehouseId };
  }
  return { ...base, adminRole: account.adminRole ?? "admin" };
}

/** Read a scoped session. Returns null for expired or malformed entries. */
export function getRoleSession(scope) {
  assertScope(scope);
  if (typeof window === "undefined") return null;
  const raw = safeParse(window.localStorage.getItem(storageKey(scope)));
  if (!raw?.session?.email || raw.session.role !== scope) return null;
  if (!raw.expiresAt || Number.isNaN(Date.parse(raw.expiresAt)) || Date.parse(raw.expiresAt) <= now()) {
    try {
      window.localStorage.removeItem(storageKey(scope));
    } catch {
      /* ignore */
    }
    return null;
  }
  return raw.session;
}

/** Validate one of the documented demo accounts and persist a scoped session. */
export async function loginRole(scope, email, password) {
  assertScope(scope);
  await tick();
  const mail = String(email ?? "").trim().toLowerCase();
  if (!mail) throw new Error("اكتب البريد الإلكتروني.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) throw new Error("اكتب بريدًا إلكترونيًا صحيحًا.");
  if (!password) throw new Error("اكتب كلمة المرور.");
  const account = ROLE_DEMO_ACCOUNTS[scope].find((a) => a.email.toLowerCase() === mail);
  if (!account) throw new Error("هذا الحساب التجريبي غير موجود في هذا النطاق.");
  if (password !== account.password) throw new Error("كلمة المرور التجريبية غير صحيحة.");

  const session = toSession(scope, account);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      storageKey(scope),
      JSON.stringify({ session, expiresAt: new Date(now() + SESSION_DURATION).toISOString(), demo: true }),
    );
  }
  notify(scope);
  return session;
}

export async function logoutRole(scope) {
  assertScope(scope);
  await tick();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(storageKey(scope));
    } catch {
      /* ignore */
    }
  }
  notify(scope);
}

/** Demo reset helper used by tests and the settings screen. */
export async function resetRoleSession(scope) {
  await logoutRole(scope);
}

function notify(scope) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("maros-role-session", { detail: { scope } }));
}

/** Subscribe to same-tab custom events and cross-tab storage events. */
export function subscribeRoleSession(scope, callback) {
  if (typeof window === "undefined") return () => {};
  const onCustom = (event) => {
    if (!event.detail?.scope || event.detail.scope === scope) callback(getRoleSession(scope));
  };
  const onStorage = (event) => {
    if (event.key === storageKey(scope)) callback(getRoleSession(scope));
  };
  window.addEventListener("maros-role-session", onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener("maros-role-session", onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

/** Only allow same-portal paths after login (prevents open redirects). */
export function safeRedirect(value, basePath) {
  if (typeof value === "string" && value.startsWith(basePath) && !value.startsWith("//")) return value;
  return `${basePath}/dashboard`;
}
