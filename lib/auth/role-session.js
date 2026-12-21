"use client";

/**
 * Role-scoped sessions for the warehouse and admin portals.
 *
 * Two modes:
 *  - mock (default): local demo sessions (this file's original behaviour).
 *  - http (NEXT_PUBLIC_DATA_MODE=http): delegates to the unified backend
 *    session in lib/auth/http-session.js. The role always comes from the
 *    backend; a Super Admin who signs in from any portal is routed to the
 *    Admin dashboard by the login screens via routeForRole().
 *
 * Storage keys:
 *   - general auth (patient/legacy)  -> maros-auth-v1
 *   - pharmacist portal              -> maros-pharmacist-v1
 *   - unified HTTP session           -> maros-auth-token / maros-refresh-token / maros-auth-user
 *   - warehouse portal (mock)        -> maros-role-session-v1:warehouse
 *   - admin portal (mock)            -> maros-role-session-v1:admin
 */

import { demoAccounts } from "@/data/mock";
import {
  isHttpMode,
  login as httpLogin,
  logout as httpLogout,
  getStoredUser,
  routeForRole,
} from "@/lib/auth/http-session";

export const ROLE_SCOPES = Object.freeze({
  WAREHOUSE: "warehouse",
  ADMIN: "admin",
});

export const ROLE_SESSION_PREFIX = "maros-role-session-v1:";
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

/**
 * Demo credentials shown on the login screens. In http mode these are the
 * real seeded backend demo accounts (demo1234); the mock-only Super Admin
 * entry is replaced by the real backend admin account.
 */
const MOCK_ADMIN_ACCOUNTS = [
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
];

const HTTP_ADMIN_ACCOUNTS = [
  {
    email: "admin@demo.maro",
    password: "demo1234",
    name: "مدير المنصة الأعلى",
    role: "admin",
    adminRole: "super_admin",
    title: "Super Admin",
    description: "حساب إداري حقيقي على الباك إند — وصول كامل",
  },
];

export const ROLE_DEMO_ACCOUNTS = {
  warehouse: [
    {
      ...demoAccounts.warehouse,
      title: "مدير المخزن التجريبي",
      description: "مخزن النور — w1 فقط",
    },
  ],
  admin: MOCK_ADMIN_ACCOUNTS,
};

/** Demo accounts that exist in the current mode (http uses real backend seeds). */
export function getDemoAccountsForMode(scope) {
  if (!isHttpMode()) return ROLE_DEMO_ACCOUNTS[scope] ?? [];
  if (scope === ROLE_SCOPES.ADMIN) return HTTP_ADMIN_ACCOUNTS;
  if (scope === ROLE_SCOPES.WAREHOUSE) {
    return [
      {
        ...demoAccounts.warehouse,
        email: "warehouse@demo.maro",
        password: "demo1234",
        title: "مدير المخزن",
        description: "حساب مخزن حقيقي على الباك إند",
      },
    ];
  }
  return [];
}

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

/** Map the unified backend user onto a portal-scoped session shape. */
function httpSessionForScope(scope, user) {
  if (!user) return null;
  const matches =
    (scope === ROLE_SCOPES.WAREHOUSE && user.role === "warehouse_manager") ||
    (scope === ROLE_SCOPES.ADMIN && user.role === "admin");
  if (!matches) return null;
  const base = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: scope,
    demo: false,
    loggedInAt: user.verifiedAt || new Date().toISOString(),
  };
  if (scope === ROLE_SCOPES.WAREHOUSE) return { ...base, warehouseId: user.warehouseId };
  return { ...base, adminRole: user.adminRole ?? "super_admin" };
}

/** Read a scoped session. Returns null for expired or malformed entries. */
export function getRoleSession(scope) {
  assertScope(scope);
  if (typeof window === "undefined") return null;
  if (isHttpMode()) return httpSessionForScope(scope, getStoredUser());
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

/** Validate credentials and persist a scoped session (backend in http mode). */
export async function loginRole(scope, email, password) {
  assertScope(scope);
  if (isHttpMode()) {
    const mail = String(email ?? "").trim().toLowerCase();
    if (!mail) throw new Error("اكتب البريد الإلكتروني.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) throw new Error("اكتب بريدًا إلكترونيًا صحيحًا.");
    if (!password) throw new Error("اكتب كلمة المرور.");
    const user = await httpLogin(mail, password);
    const session = httpSessionForScope(scope, user);
    if (session) return { ...session, backendRole: user.role };
    // Backend role decides: e.g. an admin signing in from this portal keeps
    // admin and is routed to the Admin dashboard by the login screen.
    return { ...user, role: scope, backendRole: user.role, adminRole: user.adminRole, mismatched: true };
  }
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
  if (isHttpMode()) {
    await httpLogout();
    notify(scope);
    return;
  }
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
  const HTTP_KEYS = ["maros-auth-user", "maros-auth-token", "maros-refresh-token"];
  const onStorage = (event) => {
    if (event.key === storageKey(scope) || (isHttpMode() && HTTP_KEYS.includes(event.key))) {
      callback(getRoleSession(scope));
    }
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
