// MARO Platform - Patient Search API Service
// Wraps backend patient-facing search endpoints

import { api } from "@/lib/api/client";
import type {
  MedicineSearchResponse,
  Pharmacy,
  PharmacyInventoryResponse,
  PaginatedResponse,
} from "@/types/api";

export interface SearchMedicinesParams {
  query?: string;
  medicineId?: number;
  lat: number;
  lng: number;
  radiusKm?: number;
  sort?: "nearest" | "farthest";
  minStock?: number;
  limit?: number;
  includeDemo?: boolean;
}

export const searchService = {
  /**
   * Search for medicine availability near patient location
   * GET /api/search/medicines
   * Requires authentication
   */
  async searchMedicines(params: SearchMedicinesParams): Promise<MedicineSearchResponse> {
    const { lat, lng, ...rest } = params;
    return api.get<MedicineSearchResponse>("/search/medicines", {
      lat,
      lng,
      ...rest,
    });
  },

  /**
   * Get list of active pharmacies (optionally filtered by location)
   * GET /api/pharmacies
   */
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

  /**
   * Get pharmacy details
   * GET /api/pharmacies/:id
   */
  async getPharmacy(id: number): Promise<Pharmacy> {
    return api.get<Pharmacy>(`/pharmacies/${id}`);
  },

  /**
   * Get pharmacy inventory (public view - only in-stock items)
   * GET /api/pharmacies/:id/inventory
   */
  async getPharmacyInventory(id: number, params?: {
    query?: string;
    includeDemo?: boolean;
  }): Promise<PharmacyInventoryResponse> {
    return api.get<PharmacyInventoryResponse>(`/pharmacies/${id}/inventory`, params);
  },
};