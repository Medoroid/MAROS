// MARO Platform - Auth Service (Backend Integration)
// Replaces mock auth service with real backend API calls

import { authService as apiAuthService } from "@/lib/api/services";
import type { UserSession } from "@/types";

const AUTH_STORAGE_KEY = "maros-auth-v1";
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

class AuthService {
  private session: UserSession | null = null;
  private listeners = new Set<(session: UserSession | null) => void>();

  constructor() {
    // Initialize from localStorage on client side
    if (typeof window !== "undefined") {
      this.initFromStorage();
    }
  }

  private initFromStorage(): void {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        if (data.expiresAt && new Date(data.expiresAt) > new Date()) {
          this.session = data.session;
        } else {
          localStorage.removeItem(AUTH_STORAGE_KEY);
        }
      }
    } catch (e) {
      console.warn("Failed to parse auth storage:", e);
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }

  subscribe(listener: (session: UserSession | null) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    this.listeners.forEach((listener) => listener(this.session));
  }

  private saveSession(session: UserSession): void {
    this.session = session;
    if (typeof window !== "undefined") {
      const expiresAt = new Date(Date.now() + SESSION_DURATION).toISOString();
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ session, expiresAt }));
    }
    this.notifyListeners();
  }

  private clearSession(): void {
    this.session = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
    this.notifyListeners();
  }

  // Get current session (from memory or localStorage)
  async getCurrentUser(): Promise<UserSession | null> {
    if (this.session) return this.session;

    // Try to restore from localStorage
    if (typeof window !== "undefined") {
      this.initFromStorage();
      if (this.session) return this.session;
    }

    // If we have a token, try to get user from backend
    const token = apiAuthService.getToken();
    if (token) {
      try {
        const me = await apiAuthService.me();
        const session = this.mapMeResponse(me);
        this.saveSession(session);
        return session;
      } catch (error) {
        // Token might be expired or invalid
        this.clearSession();
        apiAuthService.logout();
        return null;
      }
    }

    return null;
  }

  // Map backend /me response to frontend UserSession
  private mapMeResponse(me: any): UserSession {
    return {
      id: String(me.user.id),
      email: me.user.email,
      name: me.user.fullName,
      role: me.user.role === "warehouse_manager" ? "warehouse" : me.user.role,
      pharmacyId: me.pharmacies?.[0] ? String(me.pharmacies[0].id) : undefined,
      warehouseId: me.warehouses?.[0] ? String(me.warehouses[0].id) : undefined,
      permissions: me.user.role === "admin" ? ["*"] : [],
    };
  }

  // Login with email and password
  async login(role: "patient" | "pharmacist" | "warehouse" | "admin", email: string, password: string): Promise<UserSession> {
    // Map frontend role to backend role
    const backendRole = role === "warehouse" ? "warehouse_manager" : role;

    const response = await apiAuthService.login({ email, password });

    const session: UserSession = {
      id: String(response.user.id),
      email: response.user.email,
      name: response.user.fullName,
      role: response.user.role === "warehouse_manager" ? "warehouse" : response.user.role,
      pharmacyId: response.user.role === "pharmacist" ? undefined : undefined, // Will be fetched from /me
      warehouseId: response.user.role === "warehouse_manager" ? undefined : undefined,
      permissions: response.user.role === "admin" ? ["*"] : [],
    };

    this.saveSession(session);

    // Fetch full profile with assigned locations
    try {
      const me = await apiAuthService.me();
      const fullSession = this.mapMeResponse(me);
      this.saveSession(fullSession);
      return fullSession;
    } catch {
      return session;
    }
  }

  // Register new account (patient only in backend)
  async register(role: "patient" | "pharmacist" | "warehouse" | "admin", data: {
    email: string;
    password: string;
    name: string;
    phone?: string;
    pharmacyName?: string;
    warehouseName?: string;
  }): Promise<UserSession> {
    if (role !== "patient") {
      throw new Error("Backend only supports patient self-registration. Other roles must be created by admin.");
    }

    const response = await apiAuthService.register({
      fullName: data.name,
      email: data.email,
      password: data.password,
      phone: data.phone,
    });

    const session: UserSession = {
      id: String(response.user.id),
      email: response.user.email,
      name: response.user.fullName,
      role: "patient",
      phone: data.phone,
      permissions: [],
    };

    this.saveSession(session);
    return session;
  }

  // Logout
  async logout(): Promise<void> {
    await apiAuthService.logout();
    this.clearSession();
  }

  // Reset password (not implemented in backend yet)
  async resetPassword(email: string): Promise<{ success: boolean; message: string }> {
    // Backend doesn't have this endpoint yet
    return { success: false, message: "Password reset not available in current backend version" };
  }

  // Update password (not implemented in backend yet)
  async updatePassword(oldPassword: string, newPassword: string): Promise<{ success: boolean }> {
    // Backend doesn't have this endpoint yet
    throw new Error("Password update not available in current backend version");
  }

  // Get demo credentials (for UI display)
  getDemoCredentials() {
    return {
      patient: { email: "patient@demo.maro", password: "demo1234", name: "أحمد محمد", role: "patient" },
      pharmacist: { email: "pharmacist@demo.maro", password: "demo1234", name: "د. محمود صيدلي", role: "pharmacist", pharmacyId: "p1" },
      warehouse: { email: "warehouse@demo.maro", password: "demo1234", name: "أ. خالد مدير المخزن", role: "warehouse", warehouseId: "w1" },
      admin: { email: "admin@demo.maro", password: "demo1234", name: "مدير النظام", role: "admin" },
    };
  }
}

// Singleton instance
export const authService = new AuthService();

// React hook for auth state
export function useAuth() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    authService.getCurrentUser().then((s) => {
      if (mounted) {
        setSession(s);
        setLoading(false);
      }
    });

    const unsubscribe = authService.subscribe((s) => {
      if (mounted) setSession(s);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const login = async (role: "patient" | "pharmacist" | "warehouse" | "admin", email: string, password: string) => {
    const session = await authService.login(role, email, password);
    setSession(session);
    return session;
  };

  const logout = async () => {
    await authService.logout();
    setSession(null);
  };

  const register = async (role: "patient" | "pharmacist" | "warehouse" | "admin", data: any) => {
    const session = await authService.register(role, data);
    setSession(session);
    return session;
  };

  return {
    session,
    loading,
    login,
    logout,
    register,
    resetPassword: authService.resetPassword.bind(authService),
    updatePassword: authService.updatePassword.bind(authService),
    isAuthenticated: !!session,
    role: session?.role,
  };
}

// Import React for hook
import { useState, useEffect } from "react";