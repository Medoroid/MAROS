/**
 * Session cookie shared by the browser session layer and `proxy.ts`.
 *
 * The cookie is a lightweight, server-readable gate for SSR routing (Next.js
 * proxy cannot access localStorage). It contains only the role and an expiry —
 * never tokens. Authoritative authentication/authorization still happens on the
 * DawaLink backend for every API call via the Bearer JWT.
 */

export const SESSION_COOKIE_NAME = "maros-session";
export const SESSION_COOKIE_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export type KnownRole = "patient" | "pharmacist" | "warehouse_manager" | "warehouse" | "admin";

const KNOWN_ROLES: readonly string[] = [
  "patient",
  "pharmacist",
  "warehouse_manager",
  "warehouse",
  "admin",
];

export interface SessionCookiePayload {
  v: 1;
  role: string;
  exp: number;
}

export type SessionCookieCheck =
  | { valid: true; role: string; exp: number }
  | { valid: false; reason: "missing" | "malformed" | "expired" };

function toBase64Url(input: string): string {
  if (typeof btoa === "function") {
    return btoa(input).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  if (typeof Buffer !== "undefined") {
    return Buffer.from(input, "utf8").toString("base64url");
  }
  throw new Error("No base64 implementation available");
}

function fromBase64Url(input: string): string {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  if (typeof atob === "function") return atob(padded);
  if (typeof Buffer !== "undefined") {
    return Buffer.from(padded, "base64").toString("utf8");
  }
  throw new Error("No base64 implementation available");
}

export function buildSessionCookieValue(
  user: { role?: string | null } | null | undefined,
  nowMs: number = Date.now(),
): string {
  const role = typeof user?.role === "string" ? user.role : "";
  const payload: SessionCookiePayload = {
    v: 1,
    role,
    exp: Math.floor(nowMs / 1000) + SESSION_COOKIE_MAX_AGE_SECONDS,
  };
  return toBase64Url(JSON.stringify(payload));
}

export function parseSessionCookieValue(
  value: string | null | undefined,
  nowMs: number = Date.now(),
): SessionCookieCheck {
  if (!value) return { valid: false, reason: "missing" };
  try {
    const data = JSON.parse(fromBase64Url(value)) as Partial<SessionCookiePayload> | null;
    if (!data || data.v !== 1) return { valid: false, reason: "malformed" };
    if (typeof data.role !== "string" || !KNOWN_ROLES.includes(data.role)) {
      return { valid: false, reason: "malformed" };
    }
    if (typeof data.exp !== "number" || !Number.isFinite(data.exp)) {
      return { valid: false, reason: "malformed" };
    }
    if (data.exp <= Math.floor(nowMs / 1000)) {
      return { valid: false, reason: "expired" };
    }
    return { valid: true, role: data.role, exp: data.exp };
  } catch {
    return { valid: false, reason: "malformed" };
  }
}

/** Serialized document.cookie header that stores the readable-by-server session gate. */
export function buildSessionCookieHeader(
  user: { role?: string | null } | null | undefined,
  nowMs: number = Date.now(),
): string {
  const value = buildSessionCookieValue(user, nowMs);
  const secure =
    typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=${value}; Path=/; Max-Age=${SESSION_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

export function buildClearSessionCookieHeader(): string {
  const secure =
    typeof location !== "undefined" && location.protocol === "https:" ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${secure}`;
}
