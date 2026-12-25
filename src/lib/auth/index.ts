"use client";

/**
 * Unified auth service selector.
 *
 * `app/` and `components/` must call `getAuthService()` instead of importing
 * `mockAuthService` (or `http-session`) directly, so the active mode is chosen
 * in exactly one place and unknown modes fail fast.
 */

import * as httpSession from "../../../lib/auth/http-session";
import { mockAuthService } from "../../../lib/auth/auth-service.js";
import { getDataMode } from "./data-mode";
import {
  AuthCodeError,
  AuthErrorCode,
  getAuthErrorMessage,
  normalizeAuthErrorCode,
} from "./errors";

export * from "./errors";
export { getDataMode, isHttpDataMode } from "./data-mode";
export {
  getAppBaseUrl,
  getBackendApiBaseUrl,
  getGoogleOAuthLandingUrl,
  normalizeBaseUrl,
} from "./url";
export { SESSION_COOKIE_NAME, parseSessionCookieValue } from "./session-cookie";

export type AuthRole =
  | "patient"
  | "pharmacist"
  | "warehouse"
  | "warehouse_manager"
  | "admin";

export interface AuthUser {
  id?: string | number;
  email: string;
  name?: string;
  fullName?: string;
  phone?: string;
  role: AuthRole | string;
  pharmacyId?: string | number;
  warehouseId?: string | number;
  pharmacies?: Array<{ id: string | number; name?: string }>;
  warehouses?: Array<{ id: string | number; name?: string }>;
  verifiedAt?: string;
  fromGoogle?: boolean;
  permissions?: string[];
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  pharmacyName?: string;
  warehouseName?: string;
  city?: string;
  address?: string;
}

export interface AuthService {
  login(role: string, email: string, password: string): Promise<AuthUser>;
  register(role: string, data: RegisterPayload): Promise<AuthUser>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<AuthUser | null>;
  resetPassword(email: string): Promise<{ success: boolean; message?: string }>;
  updatePassword(oldPassword: string, newPassword: string): Promise<{ success: boolean }>;
}

function portalForRole(role: string): "patient" | "pharmacist" | "warehouse" {
  if (role === "pharmacist") return "pharmacist";
  if (role === "warehouse" || role === "warehouse_manager") return "warehouse";
  return "patient";
}

/** Adapter exposing the unified AuthService contract over lib/auth/http-session.js. */
export const httpSessionService: AuthService = {
  async login(_role, email, password) {
    return (await httpSession.login(email, password)) as AuthUser;
  },

  async register(role, data) {
    if (!data.email || !data.password || !data.name) {
      throw new AuthCodeError(AuthErrorCode.VALIDATION_ERROR, "جميع الحقول مطلوبة");
    }
    const portal = portalForRole(role);
    const payload: Record<string, unknown> = {
      fullName: data.name,
      email: data.email,
      password: data.password,
      portal,
      ...(data.phone ? { phone: data.phone } : {}),
      ...(portal === "pharmacist"
        ? { pharmacyName: data.pharmacyName, city: data.city, address: data.address }
        : {}),
      ...(portal === "warehouse"
        ? { warehouseName: data.warehouseName, city: data.city, address: data.address }
        : {}),
    };
    return (await httpSession.register(payload)) as AuthUser;
  },

  async logout() {
    await httpSession.logout();
  },

  async getCurrentUser() {
    return (await httpSession.verifySession()) as AuthUser | null;
  },

  async resetPassword(email) {
    const result = await httpSession.forgotPassword(email);
    return {
      success: true,
      message:
        result?.message ||
        "إذا كان البريد مسجلاً لدينا فستصلك رسالة تحتوي على رابط إعادة تعيين كلمة المرور.",
    };
  },

  async updatePassword(oldPassword, newPassword) {
    await httpSession.changePassword(oldPassword, newPassword);
    return { success: true };
  },
};

const mockSessionService = mockAuthService as unknown as AuthService;

/**
 * Returns the auth service for the configured NEXT_PUBLIC_DATA_MODE.
 * @throws AuthCodeError with INVALID_DATA_MODE for unknown values (fail-fast).
 */
export function getAuthService(): AuthService {
  const mode = process.env.NEXT_PUBLIC_DATA_MODE;
  if (mode === "http") return httpSessionService;
  if (mode === "mock") return mockSessionService;
  throw new AuthCodeError(
    AuthErrorCode.INVALID_DATA_MODE,
    `Invalid NEXT_PUBLIC_DATA_MODE: ${mode}`,
  );
}

export function getAuthFailureMessage(code: unknown): string {
  const normalized = normalizeAuthErrorCode(code);
  return getAuthErrorMessage(normalized ?? AuthErrorCode.UNKNOWN);
}
