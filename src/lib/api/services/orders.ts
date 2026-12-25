// MARO Platform - Orders API Service
// Wraps backend order endpoints for patients and pharmacists

import { api } from "@/lib/api/client";
import type {
  OrderCheckoutRequest,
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
   * Paginated patient orders
   * GET /api/patient/orders?page=&limit=
   */
  async getPatientOrders(params?: { page?: number; limit?: number }): Promise<PatientOrdersResponse> {
    return api.get<PatientOrdersResponse>("/patient/orders", params);
  },

  /**
   * Get order details by ID
   * GET /api/orders/:id
   */
  async getOrder(id: number): Promise<OrderResponse> {
    return api.get<OrderResponse>(`/orders/${id}`);
  },

  /**
   * Confirm a draft order (checkout) - deducts stock, applies address,
   * payment method, notes, delivery fee and optional discount code.
   * POST /api/orders/:id/checkout
   */
  async checkoutOrder(id: number, data: OrderCheckoutRequest = {}): Promise<OrderResponse> {
    return api.post<OrderResponse>(`/orders/${id}/checkout`, data);
  },

  /**
   * Cancel an order (restores stock if checked out)
   * POST /api/orders/:id/cancel
   */
  async cancelOrder(id: number): Promise<OrderResponse> {
    return api.post<OrderResponse>(`/orders/${id}/cancel`, {});
  },

  /**
   * Upload a prescription image URL or data URL for an order
   * POST /api/orders/:id/prescription
   */
  async uploadPrescription(id: number, imageUrl: string): Promise<OrderResponse> {
    return api.post<OrderResponse>(`/orders/${id}/prescription`, { imageUrl });
  },

  /**
   * Upload a real prescription image file (multipart, <= 5MB, JPEG/PNG/WebP)
   * POST /api/orders/:id/prescription/upload
   */
  async uploadPrescriptionFile(id: number, file: File | Blob, fieldName = "prescription"): Promise<OrderResponse> {
    const formData = new FormData();
    formData.append(fieldName, file);
    return api.upload<OrderResponse>(`/orders/${id}/prescription/upload`, formData);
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
    return api.get<PharmacyOrdersResponse>(`/pharmacy/${pharmacyId}/orders`, { ...filters });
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
