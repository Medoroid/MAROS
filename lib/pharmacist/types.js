/**
 * MAROS Pharmacist domain types — documentation only (the project is JavaScript).
 * These shapes are the contract shared by the mock service and the future HTTP
 * adapter. UI components never import mock datasets; they import services whose
 * methods return these shapes.
 *
 * @typedef {Object} Medicine
 * @property {string} id
 * @property {string} name
 * @property {string} nameAr
 * @property {string} activeIngredient
 * @property {string} strength
 * @property {string} form
 * @property {string} packSize
 * @property {string} category
 * @property {boolean} requiresPrescription
 *
 * @typedef {Object} Warehouse
 * @property {string} id
 * @property {string} name
 * @property {string} nameAr
 * @property {string} address
 * @property {string} area
 * @property {string} phone
 * @property {string} email
 * @property {boolean} isActive
 * @property {string} workingHours
 * @property {string} contactPerson
 *
 * @typedef {Object} WarehouseOffer
 * @property {string} id
 * @property {string} medicineId
 * @property {string} warehouseId
 * @property {number} price
 * @property {number} [originalPrice]
 * @property {number} availableQuantity
 * @property {number} minimumOrderQuantity
 * @property {number} [discountPercentage]
 * @property {"in_stock"|"low_stock"|"out_of_stock"} availability
 * @property {string} updatedAt
 *
 * @typedef {Object} PurchaseOrderItem
 * @property {string} offerId
 * @property {string} medicineId
 * @property {number} quantity
 * @property {number} unitPrice
 * @property {number} discount
 * @property {number} lineTotal
 *
 * @typedef {Object} StatusEvent
 * @property {string} status
 * @property {string} at
 * @property {string} note
 * @property {boolean} demo
 *
 * @typedef {Object} PurchaseOrder
 * @property {string} id
 * @property {string} orderNumber
 * @property {string} pharmacyId
 * @property {string} warehouseId
 * @property {PurchaseOrderItem[]} items
 * @property {number} subtotal
 * @property {number} discountTotal
 * @property {number} total
 * @property {string} status
 * @property {string} [notes]
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {StatusEvent[]} statusHistory
 *
 * @typedef {Object} PharmacyProfile
 * @property {string} id
 * @property {string} name
 * @property {string} pharmacistName
 * @property {string} phone
 * @property {string} email
 * @property {string} address
 * @property {string} licenseNumber
 * @property {string} workingHours
 *
 * @typedef {Object} PharmacistNotification
 * @property {string} id
 * @property {string} type
 * @property {string} title
 * @property {string} body
 * @property {string} [orderId]
 * @property {string} createdAt
 * @property {boolean} read
 *
 * @typedef {Object} MedicineWithOffers
 * @property {Medicine} medicine
 * @property {Array<WarehouseOffer & {warehouse: Warehouse}>} offers
 * @property {number} bestPrice
 * @property {number} bestDiscount
 * @property {number} maxQuantity
 * @property {boolean} anyAvailable
 */

import { getDataMode } from "@/lib/auth/data-mode";

export const DATA_MODE = getDataMode();

/** Demo-only credentials. Real auth must replace this module. */
export const DEMO_ACCOUNT = Object.freeze({
  email: "demo@pharmacy.example",
  password: "demo1234",
});
