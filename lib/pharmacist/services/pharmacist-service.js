/**
 * Service entry point. The UI imports ONLY this module — never mock datasets,
 * never localStorage. Set NEXT_PUBLIC_DATA_MODE=http to activate the real API
 * adapter once the Backend exists (see reports/20-pharmacist-api-integration-guide.md).
 */
import { DATA_MODE } from "../types";
import { MockPharmacistService } from "./mock-pharmacist-service";
import { HttpPharmacistService } from "./http-pharmacist-service";

let instance = null;

export function getPharmacistService() {
  if (!instance) {
    instance = DATA_MODE === "http" ? new HttpPharmacistService() : new MockPharmacistService();
  }
  return instance;
}

/**
 * @typedef {Object} PharmacistService
 * @property {() => Promise<object|null>} getSession
 * @property {(email: string, password: string) => Promise<object>} login
 * @property {() => Promise<void>} logout
 * @property {() => Promise<object>} getDashboard
 * @property {() => Promise<object>} getFilterOptions
 * @property {(filters: object) => Promise<object[]>} searchMedicines
 * @property {(id: string) => Promise<object|null>} getMedicineDetails
 * @property {(medicineId: string) => Promise<object[]>} getWarehouseOffers
 * @property {(filters?: object) => Promise<object[]>} getWarehouses
 * @property {(id: string) => Promise<object|null>} getWarehouseDetails
 * @property {(filters?: object) => Promise<object[]>} getOrders
 * @property {(id: string) => Promise<object|null>} getOrderById
 * @property {() => Promise<object>} getCart
 * @property {(offerId: string, quantity?: number) => Promise<object>} addToCart
 * @property {(offerId: string, quantity: number) => Promise<object>} updateCartItem
 * @property {(offerId: string) => Promise<object>} removeCartItem
 * @property {() => Promise<object>} clearCart
 * @property {(payload: object) => Promise<object>} createPurchaseOrder
 * @property {(id: string, status: string) => Promise<object>} updateOrderStatus
 * @property {() => Promise<object>} getProfile
 * @property {(payload: object) => Promise<object>} updateProfile
 * @property {() => Promise<object[]>} getNotifications
 * @property {(id: string) => Promise<void>} markNotificationAsRead
 * @property {() => Promise<void>} markAllNotificationsAsRead
 * @property {() => Promise<string[]>} getRecentSearches
 * @property {(query: string) => Promise<string[]>} addRecentSearch
 */
