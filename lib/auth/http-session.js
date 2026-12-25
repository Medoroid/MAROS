"use client";

/**
 * Unified HTTP session for all MARO portals (Patient, Pharmacist, Warehouse, Admin).
 *
 * Single source of truth when NEXT_PUBLIC_DATA_MODE=http:
 *   - access token (short-lived JWT)  -> localStorage "maros-auth-token"
 *   - rotating refresh token          -> localStorage "maros-refresh-token"
 *   - verified user + assignments     -> localStorage "maros-auth-user"
 *
 * The role always comes from the backend (`GET /auth/me`), never from the
 * client. After login callers must route with `routeForRole(user.role)`.
 *
 * In mock mode this module is inert (isHttpMode() === false) and the legacy
 * mock services keep working unchanged.
 */

import { getAppBaseUrl, getBackendApiBaseUrl } from "@/lib/auth/url";
import { getDataMode } from "@/lib/auth/data-mode";
import {
  AuthErrorCode,
  codeFromHttpStatus,
  getAuthErrorMessage,
  normalizeAuthErrorCode,
  oauthErrorParamToCode,
} from "@/lib/auth/errors";
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
} from "@/lib/auth/session-cookie";
import { logger } from "@/lib/logger";

const ACCESS_KEY = "maros-auth-token";
const REFRESH_KEY = "maros-refresh-token";
const USER_KEY = "maros-auth-user";

const TIMEOUT_MS = Number(process.env.NEXT_PUBLIC_API_TIMEOUT) || 30000;
const REFRESH_SKEW_SECONDS = 60;

export class AuthError extends Error {
  constructor(message, code = AuthErrorCode.UNKNOWN, status = 0) {
    super(message);
    this.name = "AuthError";
    const normalized = normalizeAuthErrorCode(code) ?? codeFromHttpStatus(status);
    this.code = normalized || AuthErrorCode.UNKNOWN;
    this.status = status;
  }
}

export function isHttpMode() {
  return getDataMode() === "http";
}

export function apiBase() {
  return getBackendApiBaseUrl();
}

/** Canonical dashboard route for each backend role. */
export function routeForRole(role) {
  switch (role) {
    case "admin":
      return "/admin/dashboard";
    case "pharmacist":
      return "/pharmacist/dashboard";
    case "warehouse_manager":
      return "/warehouse/dashboard";
    case "patient":
      return "/patient/dashboard";
    default:
      return "/role";
  }
}

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------
function safeGet(key) {
  try {
    return typeof window === "undefined" ? null : window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key, value) {
  try {
    if (typeof window !== "undefined") window.localStorage.setItem(key, value);
  } catch { /* storage may be unavailable */ }
}
function safeRemove(key) {
  try {
    if (typeof window !== "undefined") window.localStorage.removeItem(key);
  } catch { /* ignore */ }
}

export function getAccessToken() {
  return safeGet(ACCESS_KEY);
}
export function getRefreshToken() {
  return safeGet(REFRESH_KEY);
}
export function getStoredUser() {
  const raw = safeGet(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    safeRemove(USER_KEY);
    return null;
  }
}

// The Next.js proxy (server-side route protection) cannot read localStorage,
// so the session layer mirrors a lightweight non-sensitive gate cookie
// (role + expiry only, never tokens) on the frontend origin.
function syncSessionCookie(user) {
  try {
    if (typeof document !== "undefined" && user) {
      document.cookie = buildSessionCookieHeader(user);
    }
  } catch { /* cookie may be unavailable */ }
}

function clearSessionCookie() {
  try {
    if (typeof document !== "undefined") {
      document.cookie = buildClearSessionCookieHeader();
    }
  } catch { /* ignore */ }
}

function storeSession({ token, refreshToken, user }) {
  if (token) safeSet(ACCESS_KEY, token);
  if (refreshToken) safeSet(REFRESH_KEY, refreshToken);
  if (user) safeSet(USER_KEY, JSON.stringify(user));
  if (user) syncSessionCookie(user);
  notifyAuthChange();
}

function clearSessionStorage() {
  safeRemove(ACCESS_KEY);
  safeRemove(REFRESH_KEY);
  safeRemove(USER_KEY);
  clearSessionCookie();
  notifyAuthChange();
}

/** Clear local session state without calling the backend (logout always prefers logout()). */
export function clearLocalSession() {
  clearSessionStorage();
}

// Legacy keys written by portal adapters / old mock flows — cleared on logout
// so a stale token can never resurrect a session.
const LEGACY_KEYS = [
  "maros-warehouse-token",
  "maros-admin-token",
  "maros-pharmacist-token",
  "maros-auth-v1",
  "maros-role-session-v1:warehouse",
  "maros-role-session-v1:admin",
  "maros-pharmacist-v1",
];

// ---------------------------------------------------------------------------
// Change notification (same events the role-session providers subscribe to)
// ---------------------------------------------------------------------------
const listeners = new Set();
export function onSessionChange(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}
function notifyAuthChange() {
  const user = getStoredUser();
  listeners.forEach((cb) => {
    try {
      cb(user);
    } catch { /* listener errors must not break auth */ }
  });
  if (typeof window !== "undefined") {
    for (const scope of ["warehouse", "admin"]) {
      window.dispatchEvent(new CustomEvent("maros-role-session", { detail: { scope } }));
    }
    window.dispatchEvent(new CustomEvent("maros-auth-change", { detail: { user } }));
  }
}

// ---------------------------------------------------------------------------
// Token helpers
// ---------------------------------------------------------------------------
function decodeExp(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" ? payload.exp : null;
  } catch {
    return null;
  }
}

let refreshInFlight = null;

/** Refresh the access token if it is expired or about to expire. */
export async function ensureFreshToken() {
  const token = getAccessToken();
  if (!token) return false;
  const exp = decodeExp(token);
  const now = Math.floor(Date.now() / 1000);
  if (exp && exp - now > REFRESH_SKEW_SECONDS) return true;
  return refreshSession();
}

/** Rotate the refresh token. Returns true on success; clears the session on failure. */
export async function refreshSession() {
  if (refreshInFlight) return refreshInFlight;
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearSessionStorage();
    return false;
  }
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${apiBase()}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error("refresh failed");
      const data = await res.json();
      if (!data.token || !data.refreshToken) throw new Error("refresh failed");
      const user = getStoredUser();
      storeSession({ token: data.token, refreshToken: data.refreshToken, user });
      return true;
    } catch {
      clearSessionStorage();
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

/** Headers for an authenticated JSON request (auto-refreshing the token). */
export async function authHeaders(extra = {}) {
  await ensureFreshToken();
  const token = getAccessToken();
  return token ? { Authorization: `Bearer ${token}`, ...extra } : { ...extra };
}

/**
 * fetch() wrapper with auth, JSON handling, timeout and a single
 * refresh-and-retry on 401. Never falls back to mock data.
 */
export async function authFetch(path, options = {}, retried = false) {
  const { body, headers = {}, ...rest } = options;
  const init = {
    ...rest,
    headers: { ...(body !== undefined && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}), ...(await authHeaders()), ...headers },
    signal: rest.signal ?? AbortSignal.timeout(TIMEOUT_MS),
  };
  if (body !== undefined && !(body instanceof FormData)) init.body = typeof body === "string" ? body : JSON.stringify(body);

  let res;
  try {
    res = await fetch(`${apiBase()}${path}`, init);
  } catch (err) {
    if (err?.name === "TimeoutError" || err?.name === "AbortError") {
      throw new AuthError("انتهت مهلة الاتصال بالخادم.", "TIMEOUT", 408);
    }
    throw new AuthError("تعذّر الاتصال بالخادم.", "NETWORK_ERROR", 0);
  }

  if (res.status === 401 && !retried && getRefreshToken()) {
    const refreshed = await refreshSession();
    if (refreshed) return authFetch(path, options, true);
    clearSessionStorage();
    throw new AuthError("انتهت الجلسة، يرجى تسجيل الدخول مجددًا.", "SESSION_EXPIRED", 401);
  }

  let data = null;
  try {
    data = await res.json();
  } catch { /* empty body */ }

  if (!res.ok) {
    const message = data?.message || data?.error || "تعذّر إكمال الطلب.";
    const error = new AuthError(message, data?.error || `HTTP_${res.status}`, res.status);
    error.details = data?.details;
    throw error;
  }
  return data;
}

// ---------------------------------------------------------------------------
// Error translation (Arabic-first, no technical details leaked to users)
// ---------------------------------------------------------------------------
export function friendlyAuthError(err) {
  if (!err) return getAuthErrorMessage(AuthErrorCode.UNKNOWN);
  const code =
    normalizeAuthErrorCode(err.code) ?? codeFromHttpStatus(Number(err.status) || 0);
  if (code === AuthErrorCode.VALIDATION_ERROR) {
    if (Array.isArray(err.details) && err.details.length) {
      return err.details[0].message || getAuthErrorMessage(code);
    }
    if (err.message && !/zod|invalid json/i.test(err.message)) return err.message;
  }
  return getAuthErrorMessage(code);
}

// ---------------------------------------------------------------------------
// Auth operations
// ---------------------------------------------------------------------------
function toSessionUser(me) {
  const u = me.user;
  const pharmacies = me.pharmacies || [];
  const warehouses = me.warehouses || [];
  return {
    id: u.id,
    email: u.email,
    name: u.fullName || u.name || u.email,
    fullName: u.fullName || u.name || "",
    phone: u.phone || "",
    role: u.role,
    pharmacies,
    warehouses,
    pharmacyId: pharmacies[0]?.id,
    warehouseId: warehouses[0]?.id,
    adminRole: u.role === "admin" ? "super_admin" : undefined,
    verifiedAt: new Date().toISOString(),
  };
}

/** Unified login. Role comes from the backend; the caller routes with routeForRole. */
export async function login(email, password) {
  let res;
  try {
    res = await fetch(`${apiBase()}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AuthError("تعذّر الاتصال بالخادم.", "NETWORK_ERROR", 0);
  }
  let data = null;
  try {
    data = await res.json();
  } catch { /* empty */ }
  if (!res.ok) {
    const error = new AuthError(data?.message || "تعذّر إكمال الطلب.", data?.error || `HTTP_${res.status}`, res.status);
    error.details = data?.details;
    throw error;
  }
  return finalizeLogin(data);
}

async function finalizeLogin(data, { fromGoogle = false } = {}) {
  if (!data?.token || !data?.refreshToken || !data?.user) {
    throw new AuthError("استجابة غير متوقعة من الخادم.", AuthErrorCode.BAD_RESPONSE, 500);
  }
  // Verify the session server-side and fetch portal assignments BEFORE storing
  // any token, so a failed /auth/me never leaves a half-initialized session.
  let me = null;
  try {
    const res = await fetch(`${apiBase()}/auth/me`, {
      headers: { Authorization: `Bearer ${data.token}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) me = await res.json();
  } catch { /* assignments are optional */ }
  const baseUser = me
    ? toSessionUser(me)
    : { id: data.user.id, email: data.user.email, name: data.user.fullName, fullName: data.user.fullName, phone: data.user.phone || "", role: data.user.role, pharmacies: [], warehouses: [], verifiedAt: new Date().toISOString() };
  const user = fromGoogle ? { ...baseUser, fromGoogle: true } : baseUser;
  storeSession({ token: data.token, refreshToken: data.refreshToken, user });
  return user;
}

/** Public registration for the three portals. Role is assigned by the backend. */
export async function register(payload) {
  let res;
  try {
    res = await fetch(`${apiBase()}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AuthError("تعذّر الاتصال بالخادم.", "NETWORK_ERROR", 0);
  }
  let data = null;
  try {
    data = await res.json();
  } catch { /* empty */ }
  if (!res.ok) {
    const error = new AuthError(data?.message || "تعذّر إكمال الطلب.", data?.error || `HTTP_${res.status}`, res.status);
    error.details = data?.details;
    throw error;
  }
  return finalizeLogin(data);
}

/**
 * Verify the stored session against the backend (authoritative).
 * Returns the session user, or null when the session is not valid.
 * Transient network failures keep the stored session (offline tolerance).
 */
export async function verifySession({ force = false } = {}) {
  const stored = getStoredUser();
  if (!getAccessToken()) {
    clearSessionStorage();
    return null;
  }
  if (!force && stored?.verifiedAt && Date.now() - Date.parse(stored.verifiedAt) < 30_000) {
    return stored; // recently verified; avoid a request per guard mount
  }
  try {
    await ensureFreshToken();
    const res = await fetch(`${apiBase()}/auth/me`, {
      headers: { Authorization: `Bearer ${getAccessToken()}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok) {
      const me = await res.json();
      const user = toSessionUser(me);
      storeSession({ user });
      return user;
    }
    if (res.status === 401) {
      const refreshed = await refreshSession();
      if (refreshed) return verifySession({ force: true });
      clearSessionStorage();
      return null;
    }
    return stored; // other server errors: do not log the user out
  } catch {
    return stored; // network failure: keep the session, do not flash logout
  }
}

/** AuthService alias for verifySession(): returns the verified session user or null. */
export async function getSession(options) {
  return verifySession(options);
}

/** Logout: revoke server-side (best effort) and always clear local state. */
export async function logout() {
  const token = getAccessToken();
  const refreshToken = getRefreshToken();
  if (token) {
    try {
      await fetch(`${apiBase()}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ refreshToken }),
        signal: AbortSignal.timeout(5000),
      });
    } catch { /* best effort */ }
  }
  clearSessionStorage();
  LEGACY_KEYS.forEach(safeRemove);
}

export async function forgotPassword(email) {
  return authFetch("/auth/forgot-password", { method: "POST", body: { email } });
}

export async function resetPassword(token, password) {
  return authFetch("/auth/reset-password", { method: "POST", body: { token, password } });
}

export async function changePassword(currentPassword, newPassword) {
  const data = await authFetch("/auth/change-password", { method: "POST", body: { currentPassword, newPassword } });
  if (data?.token && data?.refreshToken) {
    storeSession({ token: data.token, refreshToken: data.refreshToken, user: data.user ? { ...getStoredUser(), ...toSessionUser({ user: data.user, pharmacies: getStoredUser()?.pharmacies, warehouses: getStoredUser()?.warehouses }) } : undefined });
  }
  return data;
}

/** Password strength 0..4 for the UI indicator (client-side hint only). */
export function passwordStrength(password) {
  const value = String(password || "");
  if (!value) return 0;
  let score = 0;
  if (value.length >= 8) score++;
  if (value.length >= 12) score++;
  if (/[A-Za-z]/.test(value) && /\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value) || (/[A-Z]/.test(value) && /[a-z]/.test(value))) score++;
  return Math.min(score, 4);
}

/** Backend policy hint: >=8 chars with at least one letter and one digit. */
export function passwordPolicyOk(password) {
  const value = String(password || "");
  return value.length >= 8 && value.length <= 100 && /[A-Za-z]/.test(value) && /\d/.test(value);
}

/** Is Google OAuth configured on the backend? */
export function isGoogleOAuthConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
}

/** Google OAuth base URL for initiating the flow. */
export function googleOAuthBase() {
  return `${getAppBaseUrl()}/auth/google`;
}

/**
 * Start the Google OAuth flow by redirecting to the backend authorization endpoint.
 * The backend issues state + PKCE and redirects to Google. After Google consent,
 * the backend callback issues JWT tokens and redirects to the frontend callback URL
 * with tokens in the URL fragment.
 *
 * @param portal - Optional portal hint (patient|pharmacist|warehouse|admin).
 *                 The backend uses the database role for routing, not this hint.
 * @param redirect - Optional frontend callback URL to receive tokens.
 */
export function startGoogleLogin({ portal, redirect } = {}) {
  const params = new URLSearchParams();
  if (portal) params.set('portal', portal);
  if (redirect) params.set('redirect', redirect);
  const url = `${googleOAuthBase()}/login?${params.toString()}`;
  // Full-page navigation is required for OAuth. The first-party
  // `/auth/google/login` route handler forwards to the backend authorize
  // endpoint while preserving the query string.
  if (typeof location !== "undefined") {
    // Full-page navigation into the OAuth route handler is intentional; the
    // handler immediately redirects to the backend authorize endpoint.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    location.assign(url);
  }
}

/**
 * Handle the OAuth callback page: tokens arrive in the URL fragment from the backend.
 * Awaits `/auth/me` BEFORE storing the session and firing `maros-google-success`,
 * so the stored session always contains the authoritative user, role and
 * pharmacy/warehouse assignments.
 *
 * @returns {Promise<{ ok: true, session: Object } | { ok: false, error: string }>}
 */
export async function handleGoogleCallback() {
  if (typeof window === "undefined" || typeof location === "undefined") {
    return { ok: false, error: AuthErrorCode.OAUTH_ERROR };
  }

  const cleanUrl = () => {
    try {
      window.history.replaceState({}, document.title, location.pathname);
    } catch { /* ignore */ }
  };

  const fail = (code) => {
    cleanUrl();
    logger.warn("Google OAuth callback failed", { code });
    try {
      window.dispatchEvent(
        new CustomEvent("maros-google-error", { detail: { error: code } }),
      );
    } catch { /* ignore */ }
    return { ok: false, error: code };
  };

  try {
    const query = new URLSearchParams(location.search || "");
    const hash = String(location.hash || "").replace(/^#/, "");
    const params = new URLSearchParams(hash);
    const portal = params.get("portal") || query.get("portal") || undefined;
    const errorParam = params.get("error") || query.get("error");

    if (errorParam) {
      // Maps backend provider/code-exchange failure codes (e.g. token_exchange_failed)
      // onto canonical AuthErrorCode values.
      return fail(oauthErrorParamToCode(errorParam));
    }

    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    if (!accessToken || !refreshToken) {
      return fail(AuthErrorCode.OAUTH_MISSING_TOKENS);
    }

    // Fetch authoritative profile BEFORE storing the session / firing success.
    let me = null;
    let status = 0;
    try {
      const res = await fetch(`${apiBase()}/auth/me`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      status = res.status;
      if (res.ok) me = await res.json();
    } catch {
      return fail(AuthErrorCode.PROFILE_FETCH_FAILED);
    }
    if (!me || !me.user) {
      logger.warn("Google OAuth profile fetch returned an invalid response", {
        code: AuthErrorCode.PROFILE_FETCH_FAILED,
        status,
      });
      return fail(AuthErrorCode.PROFILE_FETCH_FAILED);
    }

    const session = { ...toSessionUser(me), fromGoogle: true };
    cleanUrl();
    storeSession({ token: accessToken, refreshToken, user: session });
    logger.info("Google OAuth callback completed", { code: "OK", role: session.role });
    try {
      window.dispatchEvent(
        new CustomEvent("maros-google-success", {
          detail: { session, user: session, role: session.role, portal },
        }),
      );
    } catch { /* ignore */ }
    return { ok: true, session };
  } catch {
    // Never expose raw errors/tokens; log only the canonical code.
    logger.error("Google OAuth callback threw an unexpected error", {
      code: AuthErrorCode.UNKNOWN,
    });
    return fail(AuthErrorCode.UNKNOWN);
  }
}

// ---------------------------------------------------------------------------
// Google account linking (redirect flow, httpOnly pending cookie)
// ---------------------------------------------------------------------------

/** Backend response helper: parse JSON safely and throw a coded AuthError. */
async function parseJsonResponse(res, fallbackMessage) {
  let data = null;
  try {
    data = await res.json();
  } catch { /* empty body */ }
  if (!res.ok) {
    const code =
      normalizeAuthErrorCode(data?.error) ?? codeFromHttpStatus(res.status);
    const error = new AuthError(
      data?.message || fallbackMessage || getAuthErrorMessage(code),
      code,
      res.status,
    );
    error.details = data?.details;
    throw error;
  }
  return data;
}

/**
 * Read the pending link state from the backend httpOnly `oauth_pending_link`
 * cookie. Returns `{ email, portal, role }` or null when nothing is pending.
 */
export async function getPendingGoogleLink() {
  let res;
  try {
    res = await fetch(`${apiBase()}/auth/google/pending-link`, {
      method: "GET",
      credentials: "include",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AuthError(
      getAuthErrorMessage(AuthErrorCode.NETWORK_ERROR),
      AuthErrorCode.NETWORK_ERROR,
      0,
    );
  }
  if (res.status === 404) return null;
  return parseJsonResponse(res);
}

/**
 * Complete the pending link: verifies the existing account password and links
 * the Google identity stored in the backend httpOnly cookie, then stores the
 * returned session (tokens + verified profile + session cookie).
 */
export async function completeGooglePendingLink({ email, password }) {
  let res;
  try {
    res = await fetch(`${apiBase()}/auth/google/link-pending`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(email ? { email, password } : { password }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AuthError(
      getAuthErrorMessage(AuthErrorCode.NETWORK_ERROR),
      AuthErrorCode.NETWORK_ERROR,
      0,
    );
  }
  const data = await parseJsonResponse(res);
  return finalizeLogin(data, { fromGoogle: true });
}

/**
 * Link a Google account to an existing account using a Google ID token
 * (legacy popup/credential flow; requires password verification).
 */
export async function linkGoogleAccount({ email, password, googleCredential }) {
  let res;
  try {
    res = await fetch(`${apiBase()}/auth/google/link`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, googleCredential }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AuthError(
      getAuthErrorMessage(AuthErrorCode.NETWORK_ERROR),
      AuthErrorCode.NETWORK_ERROR,
      0,
    );
  }
  const data = await parseJsonResponse(res);
  return finalizeLogin(data, { fromGoogle: true });
}

/**
 * Pending link state lives in an httpOnly cookie owned by the backend; it can
 * only be cleared server-side (`/google/link-pending` clears it and it also
 * expires automatically after 10 minutes). This helper is intentionally inert.
 */
export function clearGoogleLink() {
  return undefined;
}
