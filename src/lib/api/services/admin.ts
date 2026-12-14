// MARO Platform - Admin API Service
// Wraps backend admin endpoints

import { api } from "@/lib/api/client";
import type {
  AdminDashboardResponse,
  AdminUser,
  AdminUsersResponse,
  AdminCreateUserRequest,
  AdminMedicine,
  AdminMedicinesResponse,
  AdminMedicineCreateRequest,
  AdminLocation,
  AdminLocationCreateRequest,
  AdminLocationUpdateRequest,
  AdminStaffResponse,
  AdminStaffAssignment,
} from "@/types/api";

export const adminService = {
  /**
   * Get admin dashboard statistics
   * GET /api/admin/dashboard
   */
  async getDashboard(): Promise<AdminDashboardResponse> {
    return api.get<AdminDashboardResponse>("/admin/dashboard");
  },

  // ============================================================================
  // User Management
  // ============================================================================

  /**
   * List all users
   * GET /api/admin/users
   */
  async getUsers(): Promise<AdminUsersResponse> {
    return api.get<AdminUsersResponse>("/admin/users");
  },

  /**
   * Create a new user (patient, pharmacist, warehouse_manager, admin)
   * POST /api/admin/users
   */
  async createUser(data: AdminCreateUserRequest): Promise<{ id: number; fullName: string; email: string; role: string }> {
    return api.post("/admin/users", data);
  },

  /**
   * Update user (activate/deactivate)
   * PATCH /api/admin/users/:id
   */
  async updateUser(id: number, isActive: boolean): Promise<{ message: string }> {
    return api.patch(`/admin/users/${id}`, { isActive });
  },

  // ============================================================================
  // Medicine Catalog Management
  // ============================================================================

  /**
   * List medicines (admin view - includes inactive)
   * GET /api/admin/medicines
   */
  async getMedicines(params?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<AdminMedicinesResponse> {
    return api.get<AdminMedicinesResponse>("/admin/medicines", params);
  },

  /**
   * Get medicine details with aliases
   * GET /api/admin/medicines/:id
   */
  async getMedicine(id: number): Promise<AdminMedicine> {
    return api.get<AdminMedicine>(`/admin/medicines/${id}`);
  },

  /**
   * Create medicine with aliases
   * POST /api/admin/medicines
   */
  async createMedicine(data: AdminMedicineCreateRequest): Promise<{ id: number }> {
    return api.post("/admin/medicines", data);
  },

  /**
   * Update medicine
   * PATCH /api/admin/medicines/:id
   */
  async updateMedicine(
    id: number,
    data: Partial<AdminMedicineCreateRequest> & { isActive?: boolean }
  ): Promise<{ message: string }> {
    return api.patch(`/admin/medicines/${id}`, data);
  },

  // ============================================================================
  // Pharmacy Management
  // ============================================================================

  /**
   * List all pharmacies
   * GET /api/admin/pharmacies
   */
  async getPharmacies(): Promise<{ items: AdminLocation[] }> {
    return api.get("/admin/pharmacies");
  },

  /**
   * Create pharmacy
   * POST /api/admin/pharmacies
   */
  async createPharmacy(data: AdminLocationCreateRequest): Promise<{ id: number }> {
    return api.post("/admin/pharmacies", data);
  },

  /**
   * Update pharmacy
   * PATCH /api/admin/pharmacies/:id
   */
  async updatePharmacy(id: number, data: AdminLocationUpdateRequest): Promise<{ message: string }> {
    return api.patch(`/admin/pharmacies/${id}`, data);
  },

  /**
   * Get pharmacy staff assignments
   * GET /api/admin/pharmacies/:id/staff
   */
  async getPharmacyStaff(pharmacyId: number): Promise<AdminStaffResponse> {
    return api.get(`/admin/pharmacies/${pharmacyId}/staff`);
  },

  /**
   * Assign pharmacist to pharmacy
   * POST /api/admin/pharmacies/:id/staff
   */
  async assignPharmacyStaff(pharmacyId: number, userId: number): Promise<{ locationId: number; userId: number; message: string }> {
    return api.post(`/admin/pharmacies/${pharmacyId}/staff`, { userId });
  },

  /**
   * Remove pharmacist from pharmacy
   * DELETE /api/admin/pharmacies/:id/staff/:userId
   */
  async removePharmacyStaff(pharmacyId: number, userId: number): Promise<void> {
    return api.delete(`/admin/pharmacies/${pharmacyId}/staff/${userId}`);
  },

  // ============================================================================
  // Warehouse Management
  // ============================================================================

  /**
   * List all warehouses
   * GET /api/admin/warehouses
   */
  async getWarehouses(): Promise<{ items: AdminLocation[] }> {
    return api.get("/admin/warehouses");
  },

  /**
   * Create warehouse
   * POST /api/admin/warehouses
   */
  async createWarehouse(data: AdminLocationCreateRequest): Promise<{ id: number }> {
    return api.post("/admin/warehouses", data);
  },

  /**
   * Update warehouse
   * PATCH /api/admin/warehouses/:id
   */
  async updateWarehouse(id: number, data: AdminLocationUpdateRequest): Promise<{ message: string }> {
    return api.patch(`/admin/warehouses/${id}`, data);
  },

  /**
   * Get warehouse staff assignments
   * GET /api/admin/warehouses/:id/staff
   */
  async getWarehouseStaff(warehouseId: number): Promise<AdminStaffResponse> {
    return api.get(`/admin/warehouses/${warehouseId}/staff`);
  },

  /**
   * Assign warehouse manager to warehouse
   * POST /api/admin/warehouses/:id/staff
   */
  async assignWarehouseStaff(warehouseId: number, userId: number): Promise<{ locationId: number; userId: number; message: string }> {
    return api.post(`/admin/warehouses/${warehouseId}/staff`, { userId });
  },

  /**
   * Remove warehouse manager from warehouse
   * DELETE /api/admin/warehouses/:id/staff/:userId
   */
  async removeWarehouseStaff(warehouseId: number, userId: number): Promise<void> {
    return api.delete(`/admin/warehouses/${warehouseId}/staff/${userId}`);
  },
};