// MARO Platform - Warehouses API Service
// Wraps backend warehouse endpoints for pharmacists and warehouse managers

import { api } from "@/lib/api/client";
import type {
  Warehouse,
  WarehouseSearchResponse,
  WarehouseInventoryResponse,
  PaginatedResponse,
} from "@/types/api";

export interface SearchWarehousesParams {
  query: string;
  lat: number;
  lng: number;
  radiusKm?: number;
  sort?: "nearest" | "farthest";
  limit?: number;
  includeDemo?: boolean;
}

export const warehousesService = {
  /**
   * Search warehouse inventory by medicine and distance
   * GET /api/warehouses/search
   * Requires pharmacist/warehouse_manager/admin role
   */
  async search(params: SearchWarehousesParams): Promise<WarehouseSearchResponse> {
    const { lat, lng, ...rest } = params;
    return api.get<WarehouseSearchResponse>("/warehouses/search", {
      lat,
      lng,
      ...rest,
    });
  },

  /**
   * List active warehouses
   * GET /api/warehouses
   * Requires pharmacist/warehouse_manager/admin role
   */
  async list(params?: {
    lat?: number;
    lng?: number;
    radiusKm?: number;
    sort?: "nearest" | "farthest";
    city?: string;
  }): Promise<PaginatedResponse<Warehouse>> {
    return api.get<PaginatedResponse<Warehouse>>("/warehouses", params);
  },

  /**
   * Get warehouse details
   * GET /api/warehouses/:id
   * Requires pharmacist/warehouse_manager/admin role
   */
  async getById(id: number): Promise<Warehouse> {
    return api.get<Warehouse>(`/warehouses/${id}`);
  },

  /**
   * Get warehouse inventory (public view)
   * GET /api/warehouses/:id/inventory
   * Requires pharmacist/warehouse_manager/admin role
   */
  async getInventory(id: number, query?: string): Promise<WarehouseInventoryResponse> {
    return api.get<WarehouseInventoryResponse>(`/warehouses/${id}/inventory`, { query });
  },
};