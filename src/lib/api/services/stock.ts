// MARO Platform - Stock Management API Service
// Wraps backend inventory management endpoints

import { api } from "@/lib/api/client";
import type {
  InventoryUpsertRequest,
  InventoryPatchRequest,
  InventoryItemResponse,
  LocationInfo,
  StockAuditEntry,
} from "@/types/api";

export const stockService = {
  // ============================================================================
  // Pharmacy Inventory (Pharmacist)
  // ============================================================================

  /**
   * Get pharmacy inventory (full view including zero stock)
   * GET /api/pharmacy/:pharmacyId/inventory
   */
  async getPharmacyInventory(pharmacyId: number, query?: string): Promise<{
    location: LocationInfo;
    items: InventoryItemResponse[];
  }> {
    return api.get(`/pharmacy/${pharmacyId}/inventory`, { query });
  },

  /**
   * Add or replace pharmacy stock (upsert)
   * PUT /api/pharmacy/:pharmacyId/inventory
   */
  async upsertPharmacyStock(
    pharmacyId: number,
    data: InventoryUpsertRequest
  ): Promise<{ message: string; item: InventoryItemResponse }> {
    return api.put(`/pharmacy/${pharmacyId}/inventory`, data);
  },

  /**
   * Update existing pharmacy stock
   * PATCH /api/pharmacy/:pharmacyId/inventory/:medicineId
   */
  async patchPharmacyStock(
    pharmacyId: number,
    medicineId: number,
    data: InventoryPatchRequest
  ): Promise<{ message: string; item: InventoryItemResponse }> {
    return api.patch(`/pharmacy/${pharmacyId}/inventory/${medicineId}`, data);
  },

  /**
   * Delete pharmacy stock row
   * DELETE /api/pharmacy/:pharmacyId/inventory/:medicineId
   */
  async deletePharmacyStock(pharmacyId: number, medicineId: number): Promise<void> {
    return api.delete(`/pharmacy/${pharmacyId}/inventory/${medicineId}`);
  },

  /**
   * Get pharmacy stock audit history
   * GET /api/pharmacy/:pharmacyId/stock-history
   */
  async getPharmacyStockHistory(
    pharmacyId: number,
    limit = 50
  ): Promise<{ items: StockAuditEntry[] }> {
    return api.get(`/pharmacy/${pharmacyId}/stock-history`, { limit });
  },

  // ============================================================================
  // Warehouse Inventory (Warehouse Manager)
  // ============================================================================

  /**
   * Get warehouse inventory (full view including zero stock)
   * GET /api/warehouse/:warehouseId/inventory
   */
  async getWarehouseInventory(warehouseId: number, query?: string): Promise<{
    location: LocationInfo;
    items: InventoryItemResponse[];
  }> {
    return api.get(`/warehouse/${warehouseId}/inventory`, { query });
  },

  /**
   * Add or replace warehouse stock (upsert)
   * PUT /api/warehouse/:warehouseId/inventory
   */
  async upsertWarehouseStock(
    warehouseId: number,
    data: InventoryUpsertRequest
  ): Promise<{ message: string; item: InventoryItemResponse }> {
    return api.put(`/warehouse/${warehouseId}/inventory`, data);
  },

  /**
   * Update existing warehouse stock
   * PATCH /api/warehouse/:warehouseId/inventory/:medicineId
   */
  async patchWarehouseStock(
    warehouseId: number,
    medicineId: number,
    data: InventoryPatchRequest
  ): Promise<{ message: string; item: InventoryItemResponse }> {
    return api.patch(`/warehouse/${warehouseId}/inventory/${medicineId}`, data);
  },

  /**
   * Delete warehouse stock row
   * DELETE /api/warehouse/:warehouseId/inventory/:medicineId
   */
  async deleteWarehouseStock(warehouseId: number, medicineId: number): Promise<void> {
    return api.delete(`/warehouse/${warehouseId}/inventory/${medicineId}`);
  },

  /**
   * Get warehouse stock audit history
   * GET /api/warehouse/:warehouseId/stock-history
   */
  async getWarehouseStockHistory(
    warehouseId: number,
    limit = 50
  ): Promise<{ items: StockAuditEntry[] }> {
    return api.get(`/warehouse/${warehouseId}/stock-history`, { limit });
  },
};