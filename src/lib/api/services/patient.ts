// MARO Platform - Patient API Service
// Wraps backend patient endpoints: profile, addresses, favorites, notifications.

import { api } from "@/lib/api/client";
import type {
  AddressCreateRequest,
  AddressResponse,
  AddressesResponse,
  NotificationsResponse,
  NotificationResponse,
  PatientProfileResponse,
  SavedMedicineCreateRequest,
  SavedMedicineResponse,
  SavedMedicinesResponse,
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
};
