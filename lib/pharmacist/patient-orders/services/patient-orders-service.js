/**
 * Entry point for incoming patient orders. UI imports ONLY this module.
 * NEXT_PUBLIC_DATA_MODE=http activates the real adapter once the Backend exists.
 */
import { DATA_MODE } from "../../types";
import { MockPatientOrdersService } from "./mock-patient-orders-service";
import { HttpPatientOrdersService } from "./http-patient-orders-service";

let instance = null;

export function getPatientOrdersService() {
  if (!instance) {
    instance = DATA_MODE === "http" ? new HttpPatientOrdersService() : new MockPatientOrdersService();
  }
  return instance;
}

/**
 * @typedef {Object} PatientOrdersService
 * @property {(filters?: object) => Promise<object[]>} getPatientOrders
 * @property {(id: string) => Promise<object|null>} getPatientOrderById
 * @property {() => Promise<object>} getPatientOrderSummary
 * @property {(orderId: string) => Promise<object|null>} getPrescriptionAttachment
 * @property {(orderId: string, decision: string, reason?: string) => Promise<object>} reviewPrescription
 * @property {(orderId: string) => Promise<object>} acceptPatientOrder
 * @property {(orderId: string, reason: string) => Promise<object>} rejectPatientOrder
 * @property {(orderId: string, status: string) => Promise<object>} updatePatientOrderStatus
 * @property {(orderId: string) => Promise<object[]>} getPatientOrderHistory
 * @property {() => Promise<object[]>} getPatientOrderNotifications
 * @property {(id: string) => Promise<void>} markPatientNotificationAsRead
 * @property {() => Promise<void>} markAllPatientNotificationsAsRead
 * @property {() => Promise<void>} resetPatientOrdersDemo
 */
