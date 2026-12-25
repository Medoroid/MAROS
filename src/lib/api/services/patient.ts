// MARO Platform - Patient API Service
// Wraps backend patient endpoints: profile, addresses, favorites, notifications,
// cart, search history and discount codes.

import { api } from "@/lib/api/client";
import type {
  AddressCreateRequest,
  AddressResponse,
  AddressesResponse,
  CartAddRequest,
  CartResponse,
  CartUpdateRequest,
  DiscountApplyRequest,
  DiscountApplyResponse,
  NotificationsResponse,
  NotificationResponse,
  PaginatedResponse,
  Pharmacy,
  PatientProfileResponse,
  SavedMedicineCreateRequest,
  SavedMedicineResponse,
  SavedMedicinesResponse,
  SearchHistoryCreateRequest,
  SearchHistoryResponse,
} from "@/types/api";

export const patientService = {
  // ---------------------------------------------------------------------------
  // Profile
  // ---------------------------------------------------------------------------

  async getProfile(): Promise<PatientProfileResponse> {
    return api.get<PatientProfileResponse>("/patient/profile");
  },

  async updateProfile(data: { fullName?: string; phone?: string | null }): Promise<PatientProfileResponse> {
    return api.patch<PatientProfileResponse>("/patient/profile", data);
  },

  // ---------------------------------------------------------------------------
  // Addresses
  // ---------------------------------------------------------------------------

  async getAddresses(): Promise<AddressesResponse> {
    return api.get<AddressesResponse>("/patient/addresses");
  },

  async createAddress(data: AddressCreateRequest): Promise<AddressResponse> {
    return api.post<AddressResponse>("/patient/addresses", data);
  },

  async updateAddress(id: number, data: Partial<AddressCreateRequest>): Promise<AddressResponse> {
    return api.patch<AddressResponse>(`/patient/addresses/${id}`, data);
  },

  async deleteAddress(id: number): Promise<void> {
    return api.delete<void>(`/patient/addresses/${id}`);
  },

  // ---------------------------------------------------------------------------
  // Saved medicines / favorites
  // ---------------------------------------------------------------------------

  async getSavedMedicines(): Promise<SavedMedicinesResponse> {
    return api.get<SavedMedicinesResponse>("/patient/saved-medicines");
  },

  async saveMedicine(data: SavedMedicineCreateRequest): Promise<SavedMedicineResponse> {
    return api.post<SavedMedicineResponse>("/patient/saved-medicines", data);
  },

  async updateSavedMedicine(
    medicineId: number,
    data: { notes?: string; priceAlert?: boolean; targetPrice?: number | null }
  ): Promise<SavedMedicineResponse> {
    return api.patch<SavedMedicineResponse>(`/patient/saved-medicines/${medicineId}`, data);
  },

  async unsaveMedicine(medicineId: number): Promise<void> {
    return api.delete<void>(`/patient/saved-medicines/${medicineId}`);
  },

  // ---------------------------------------------------------------------------
  // Notifications
  // ---------------------------------------------------------------------------

  async getNotifications(params?: { unreadOnly?: boolean; limit?: number }): Promise<NotificationsResponse> {
    return api.get<NotificationsResponse>("/patient/notifications", {
      unreadOnly: params?.unreadOnly ? "true" : undefined,
      limit: params?.limit,
    });
  },

  async createNotification(data: {
    type?: string;
    title: string;
    body?: string;
    data?: Record<string, unknown>;
  }): Promise<NotificationResponse> {
    return api.post<NotificationResponse>("/patient/notifications", data);
  },

  async markNotificationRead(id: number): Promise<void> {
    return api.patch<void>(`/patient/notifications/${id}/read`, {});
  },

  async markAllNotificationsRead(): Promise<{ updated: number }> {
    return api.post<{ updated: number }>("/patient/notifications/read-all", {});
  },

  // ---------------------------------------------------------------------------
  // Cart (server-side, per patient)
  // ---------------------------------------------------------------------------

  async getCart(): Promise<CartResponse> {
    return api.get<CartResponse>("/patient/cart");
  },

  async addToCart(data: CartAddRequest): Promise<CartResponse> {
    return api.post<CartResponse>("/patient/cart", data);
  },

  async updateCartItem(data: CartUpdateRequest): Promise<CartResponse> {
    return api.patch<CartResponse>("/patient/cart", data);
  },

  async clearCart(): Promise<void> {
    return api.delete<void>("/patient/cart");
  },

  // ---------------------------------------------------------------------------
  // Search history
  // ---------------------------------------------------------------------------

  async getSearchHistory(limit?: number): Promise<SearchHistoryResponse> {
    return api.get<SearchHistoryResponse>("/patient/search-history", { limit });
  },

  async addSearchHistory(data: SearchHistoryCreateRequest): Promise<SearchHistoryResponse> {
    return api.post<SearchHistoryResponse>("/patient/search-history", data);
  },

  async deleteSearchHistory(id: number): Promise<void> {
    return api.delete<void>(`/patient/search-history/${id}`);
  },

  async clearSearchHistory(): Promise<void> {
    return api.delete<void>("/patient/search-history");
  },

  // ---------------------------------------------------------------------------
  // Discount codes
  // ---------------------------------------------------------------------------

  async applyDiscountCode(data: DiscountApplyRequest): Promise<DiscountApplyResponse> {
    return api.post<DiscountApplyResponse>("/discounts/apply", data);
  },

  // ---------------------------------------------------------------------------
  // Pharmacies (public catalog)
  // ---------------------------------------------------------------------------

  async getPharmacies(params?: {
    lat?: number;
    lng?: number;
    radiusKm?: number;
    sort?: "nearest" | "farthest";
    city?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Pharmacy>> {
    return api.get<PaginatedResponse<Pharmacy>>("/pharmacies", params);
  },
};
