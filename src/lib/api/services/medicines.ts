// MARO Platform - Medicines API Service
// Wraps backend medicine catalog endpoints

import { api } from "@/lib/api/client";
import type {
  Medicine,
  MedicineSearchResponse,
  MedicineSuggestion,
  MedicineAlternativesResponse,
  PaginatedResponse,
} from "@/types/api";

export const medicinesService = {
  /**
   * Get autocomplete suggestions for medicine names
   * GET /api/medicines/suggest?q=...&limit=...
   */
  async suggest(query: string, limit = 10): Promise<MedicineSuggestion> {
    return api.get<MedicineSuggestion>("/medicines/suggest", { q: query, limit });
  },

  /**
   * Browse or search medicine catalog
   * GET /api/medicines?search=...&page=...&limit=...
   */
  async list(search = "", page = 1, limit = 20): Promise<PaginatedResponse<Medicine>> {
    return api.get<PaginatedResponse<Medicine>>("/medicines", { search, page, limit });
  },

  /**
   * Get medicine details by ID
   * GET /api/medicines/:id
   */
  async getById(id: number): Promise<Medicine> {
    return api.get<Medicine>(`/medicines/${id}`);
  },

  /**
   * Get medicines with same catalog attributes (not clinical equivalents)
   * GET /api/medicines/:id/alternatives
   */
  async getAlternatives(id: number): Promise<MedicineAlternativesResponse> {
    return api.get<MedicineAlternativesResponse>(`/medicines/${id}/alternatives`);
  },
};