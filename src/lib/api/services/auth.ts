// MARO Platform - Auth API Service
// Wraps backend authentication endpoints

import { api, auth } from "@/lib/api/client";
import type {
  RegisterRequest,
  LoginRequest,
  AuthResponse,
  MeResponse,
} from "@/types/api";

export const authService = {
  /**
   * Register a new patient account
   * POST /api/auth/register
   */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/register", data, { skipAuth: true });
    if (response.token) {
      auth.setToken(response.token);
    }
    return response;
  },

  /**
   * Login with email and password
   * POST /api/auth/login
   */
  async login(data: LoginRequest): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>("/auth/login", data, { skipAuth: true });
    if (response.token) {
      auth.setToken(response.token);
    }
    return response;
  },

  /**
   * Get current user profile and assigned locations
   * GET /api/auth/me
   */
  async me(): Promise<MeResponse> {
    return api.get<MeResponse>("/auth/me");
  },

  /**
   * Logout - clears local token
   * Note: Backend doesn't have a logout endpoint (stateless JWT)
   */
  async logout(): Promise<void> {
    auth.clearToken();
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return auth.isAuthenticated();
  },

  /**
   * Get stored token
   */
  getToken(): string | null {
    return auth.getToken();
  },
};