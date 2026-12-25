"use client";

import { demoAccounts } from "@/data/mock";
import { createMockNotification } from "@/data/mock";
import {
  isHttpMode,
  login as httpLogin,
  logout as httpLogout,
  register as httpRegister,
  verifySession,
  forgotPassword,
  changePassword,
} from "@/lib/auth/http-session";
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
} from "@/lib/auth/session-cookie";

/**
 * Auth Service
 * - http mode (NEXT_PUBLIC_DATA_MODE=http): real backend via lib/auth/http-session.js
 * - mock mode: client-side demo authentication with localStorage persistence
 */

const AUTH_STORAGE_KEY = "maros-auth-v1";
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

const PORTAL_BY_ROLE = { patient: "patient", pharmacist: "pharmacist", warehouse: "warehouse", warehouse_manager: "warehouse" };

class MockAuthService {
  constructor() {
    this.session = null;
    this.listeners = new Set();
  }

  // Initialize from backend (http) or localStorage (mock)
  async init() {
    if (typeof window === "undefined") return null;

    if (isHttpMode()) {
      try {
        const user = await verifySession();
        this.session = user;
        this.notifyListeners();
        return user;
      } catch {
        this.session = null;
        this.notifyListeners();
        return null;
      }
    }

    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        // Check session expiry
        if (data.expiresAt && new Date(data.expiresAt) > new Date()) {
          this.session = data.session;
          this.notifyListeners();
          return this.session;
        } else {
          // Expired session
          localStorage.removeItem(AUTH_STORAGE_KEY);
        }
      }
    } catch (e) {
      console.warn("Failed to parse auth storage:", e);
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
    return null;
  }

  // Subscribe to auth changes
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners() {
    this.listeners.forEach((listener) => listener(this.session));
  }

  // Save session to localStorage
  saveSession(session) {
    this.session = session;
    if (typeof window !== "undefined") {
      const expiresAt = new Date(Date.now() + SESSION_DURATION).toISOString();
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ session, expiresAt }));
      try {
        document.cookie = buildSessionCookieHeader(session);
      } catch { /* cookie may be unavailable */ }
    }
    this.notifyListeners();
  }

  // Clear session
  clearSession() {
    this.session = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      try {
        document.cookie = buildClearSessionCookieHeader();
      } catch { /* ignore */ }
    }
    this.notifyListeners();
  }

  // Get current session
  async getCurrentUser() {
    if (isHttpMode()) {
      const user = await verifySession();
      this.session = user;
      return user;
    }
    if (!this.session) await this.init();
    return this.session;
  }

  // Login (real backend in http mode; demo accounts in mock mode)
  async login(role, email, password) {
    if (isHttpMode()) {
      const user = await httpLogin(email, password);
      this.session = user;
      this.notifyListeners();
      return user;
    }

    await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate network delay

    const account = demoAccounts[role];
    if (!account) {
      throw new Error("دور غير صحيح");
    }

    if (email.toLowerCase() !== account.email.toLowerCase()) {
      throw new Error("هذا الحساب التجريبي غير موجود");
    }

    if (password !== account.password) {
      throw new Error("كلمة السر التجريبية غير صحيحة");
    }

    const session = {
      id: `user-${role}-${Date.now()}`,
      email: account.email,
      name: account.name,
      role: account.role,
      pharmacyId: account.pharmacyId,
      warehouseId: account.warehouseId,
      permissions: account.role === "admin" ? ["*"] : [],
    };

    this.saveSession(session);
    return session;
  }

  // Logout
  async logout() {
    if (isHttpMode()) {
      await httpLogout();
      this.session = null;
      this.notifyListeners();
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
    this.clearSession();
  }

  // Register (real backend in http mode; local demo account in mock mode)
  async register(role, data) {
    if (isHttpMode()) {
      if (!data.email || !data.password || !data.name) {
        throw new Error("جميع الحقول مطلوبة");
      }
      const user = await httpRegister({
        fullName: data.name,
        email: data.email,
        password: data.password,
        phone: data.phone || undefined,
        portal: PORTAL_BY_ROLE[role] || "patient",
        ...(role === "pharmacist" ? { pharmacyName: data.pharmacyName, city: data.city, address: data.address } : {}),
        ...(role === "warehouse" || role === "warehouse_manager" ? { warehouseName: data.warehouseName, city: data.city, address: data.address } : {}),
      });
      this.session = user;
      this.notifyListeners();
      return user;
    }

    await new Promise((resolve) => setTimeout(resolve, 500));

    // Validate
    if (!data.email || !data.password || !data.name) {
      throw new Error("جميع الحقول مطلوبة");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      throw new Error("بريد إلكتروني غير صحيح");
    }

    if (data.password.length < 6) {
      throw new Error("كلمة السر يجب أن تكون 6 أحرف على الأقل");
    }

    // Check if email already exists in demo accounts
    const existingRole = Object.values(demoAccounts).find((a) => a.email.toLowerCase() === data.email.toLowerCase());
    if (existingRole) {
      throw new Error("هذا البريد الإلكتروني مستخدم بالفعل");
    }

    // Create demo session
    const session = {
      id: `user-${role}-${Date.now()}`,
      email: data.email.toLowerCase(),
      name: data.name,
      role,
      phone: data.phone || "",
      pharmacyId: data.pharmacyName ? `pharmacy-${Date.now()}` : undefined,
      warehouseId: data.warehouseName ? `warehouse-${Date.now()}` : undefined,
      permissions: [],
    };

    this.saveSession(session);
    return session;
  }

  // Reset password (real backend in http mode)
  async resetPassword(email) {
    if (isHttpMode()) {
      const result = await forgotPassword(email);
      return { success: true, message: result?.message || "تم إرسال رابط إعادة تعيين كلمة المرور إذا كان البريد مسجلاً." };
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
    // Demo: just return success
    return { success: true, message: "تم إرسال رابط إعادة تعيين كلمة المرور (محاكاة)" };
  }

  // Update password (real backend in http mode)
  async updatePassword(oldPassword, newPassword) {
    if (isHttpMode()) {
      if (!this.session) throw new Error("غير مسجل دخول");
      await changePassword(oldPassword, newPassword);
      return { success: true };
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (!this.session) throw new Error("غير مسجل دخول");
    // Demo: just return success
    return { success: true };
  }

  // Get demo credentials for UI
  getDemoCredentials() {
    return demoAccounts;
  }
}

// Singleton instance
export const mockAuthService = new MockAuthService();

// React hook for auth state
export function useAuth() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    mockAuthService.init().then((s) => {
      if (mounted) {
        setSession(s);
        setLoading(false);
      }
    });

    const unsubscribe = mockAuthService.subscribe((s) => {
      if (mounted) setSession(s);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const login = async (role, email, password) => {
    const session = await mockAuthService.login(role, email, password);
    setSession(session);
    return session;
  };

  const logout = async () => {
    await mockAuthService.logout();
    setSession(null);
  };

  const register = async (role, data) => {
    const session = await mockAuthService.register(role, data);
    setSession(session);
    return session;
  };

  return {
    session,
    loading,
    login,
    logout,
    register,
    resetPassword: mockAuthService.resetPassword.bind(mockAuthService),
    updatePassword: mockAuthService.updatePassword.bind(mockAuthService),
    isAuthenticated: !!session,
    role: session?.role,
  };
}

// Import React for hook
import { useState, useEffect } from "react";