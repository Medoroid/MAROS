// MARO Platform - Orders API Service
// Wraps backend order endpoints for patients and pharmacists

import { api } from "@/lib/api/client";
import type {
  OrderCreateRequest,
  OrderResponse,
  PatientOrdersResponse,
  PharmacyOrdersResponse,
  PharmacyOrderFilters,
} from "@/types/api";

export const ordersService = {
  // ============================================================================
  // Patient Orders
  // ============================================================================

  /**
   * Create a new draft order
   * POST /api/orders
   */
  async createOrder(data: OrderCreateRequest): Promise<OrderResponse> {
    return api.post<OrderResponse>("/orders", data);
  },

  /**
   * List patient's orders (including drafts)
   * GET /api/orders
   */
  async getOrders(limit = 50): Promise<PatientOrdersResponse> {
    return api.get<PatientOrdersResponse>("/orders", { limit });
  },

  /**
   * Get order details by ID
   * GET /api/orders/:id
   */
  async getOrder(id: number): Promise<OrderResponse> {
    return api.get<OrderResponse>(`/orders/${id}`);
  },

  /**
   * Confirm a draft order (checkout) - deducts stock
   * POST /api/orders/:id/checkout
   */
  async checkoutOrder(id: number): Promise<OrderResponse> {
    return api.post<OrderResponse>(`/orders/${id}/checkout`, {});
  },

  /**
   * Cancel an order (restores stock if checked out)
   * POST /api/orders/:id/cancel
   */
  async cancelOrder(id: number): Promise<OrderResponse> {
    return api.post<OrderResponse>(`/orders/${id}/cancel`, {});
  },

  /**
   * Upload a prescription image URL for an order that requires one
   * POST /api/orders/:id/prescription
   */
  async uploadPrescription(id: number, imageUrl: string): Promise<OrderResponse> {
    return api.post<OrderResponse>(`/orders/${id}/prescription`, { imageUrl });
  },

  // ============================================================================
  // Pharmacy Orders (Pharmacist view)
  // ============================================================================

  /**
   * List orders for a pharmacy (checked-out orders only)
   * GET /api/pharmacy/:pharmacyId/orders
   */
  async getPharmacyOrders(
    pharmacyId: number,
    filters?: PharmacyOrderFilters
  ): Promise<PharmacyOrdersResponse> {
    return api.get<PharmacyOrdersResponse>(`/pharmacy/${pharmacyId}/orders`, filters);
  },

  /**
   * Get pharmacy order details
   * GET /api/pharmacy/:pharmacyId/orders/:orderId
   */
  async getPharmacyOrder(pharmacyId: number, orderId: number): Promise<OrderResponse> {
    return api.get<OrderResponse>(`/pharmacy/${pharmacyId}/orders/${orderId}`);
  },

  /**
   * Update order status (preparing, fulfilled, rejected)
   * PATCH /api/pharmacy/:pharmacyId/orders/:orderId
   */
  async updatePharmacyOrderStatus(
    pharmacyId: number,
    orderId: number,
    status: "preparing" | "fulfilled" | "rejected"
  ): Promise<OrderResponse> {
    return api.patch<OrderResponse>(`/pharmacy/${pharmacyId}/orders/${orderId}`, { status });
  },
};