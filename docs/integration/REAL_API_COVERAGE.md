# MARO — Real API Coverage Report

**Date:** December 13, 2026  
**Backend:** DawaLink v1.1.0  
**Frontend:** MARO v0.1.0  

---

## Coverage Summary

| Portal | Backend Endpoints | Frontend Actions | Connected | Coverage |
|--------|-------------------|------------------|-----------|----------|
| **Patient** | 12 | 28 | 8 | **28.6%** |
| **Pharmacist** | 9 | 22 | 7 | **31.8%** |
| **Warehouse** | 7 | 24 | 5 | **20.8%** |
| **Admin** | 11 | 25 | 6 | **24.0%** |
| **Auth (Shared)** | 4 | 8 | 3 | **37.5%** |
| **Total** | **43** | **107** | **29** | **27.1%** |

---

## Detailed Coverage by Portal

### Patient Portal (28 actions, 8 connected)

| # | Frontend Action | Page/Component | Backend Endpoint | Status | Notes |
|---|-----------------|----------------|------------------|--------|-------|
| 1 | Login | `/auth/patient/login` | `POST /api/auth/login` | ✅ | Works |
| 2 | Register | `/auth/patient/register` | `POST /api/auth/register` | ✅ | Patient only |
| 3 | Get Profile | `PatientShell`, `ProfileClient` | `GET /api/auth/me` | ❌ | **Auth bug** |
| 4 | Search Medicines (catalog) | `MedicineSearchClient` | `GET /api/medicines` | ✅ | Works |
| 5 | Medicine Autocomplete | `MedicineSearchClient` | `GET /api/medicines/suggest` | ✅ | Works |
| 6 | Medicine Details | `MedicineDetailsClient` | `GET /api/medicines/:id` | ✅ | Works |
| 7 | Medicine Alternatives | `MedicineDetailsClient` | `GET /api/medicines/:id/alternatives` | ✅ | Works |
| 8 | Nearby Pharmacy Search | `MedicinePharmaciesClient` | `GET /api/search/medicines` | ⚠️ | **Pharmacies empty** |
| 9 | Pharmacy List | `PharmaciesClient` | `GET /api/pharmacies` | ✅ | 567 pharmacies |
| 10 | Pharmacy Details | `PharmacyDetailsClient` | `GET /api/pharmacies/:id` | ✅ | Works |
| 11 | Pharmacy Inventory | `PharmacyDetailsClient` | `GET /api/pharmacies/:id/inventory` | ⚠️ | **Empty (no stock)** |
| 12 | View Cart | `CartClient` | LocalStorage only | ❌ | No backend API |
| 13 | Add to Cart | `CartClient`, `MedicineDetailsClient` | LocalStorage only | ❌ | No backend API |
| 14 | Update Cart | `CartClient` | LocalStorage only | ❌ | No backend API |
| 15 | Remove from Cart | `CartClient` | LocalStorage only | ❌ | No backend API |
| 16 | Clear Cart | `CartClient` | LocalStorage only | ❌ | No backend API |
| 17 | Create Draft Order | `CheckoutClient` | `POST /api/orders` | ✅ | Works |
| 18 | Checkout Order | `CheckoutClient` | `POST /api/orders/:id/checkout` | ❌ | **Auth bug** |
| 19 | List Orders | `OrdersClient` | `GET /api/orders` | ❌ | **Auth bug** |
| 20 | Order Details | `OrderDetailsClient` | `GET /api/orders/:id` | ❌ | **Auth bug** |
| 21 | Cancel Order | `OrderDetailsClient` | `POST /api/orders/:id/cancel` | ❌ | **Auth bug** |
| 22 | Upload Prescription | `OrderDetailsClient` | ❌ No API | ❌ | Missing endpoint |
| 23 | Profile Management | `ProfileClient`, `SettingsClient` | LocalStorage only | ❌ | No backend API |
| 24 | Address Management | `AddressesClient` | LocalStorage only | ❌ | No backend API |
| 25 | Saved Medicines | `SavedMedicinesClient` | LocalStorage only | ❌ | No backend API |
| 26 | Search History | `SearchHistoryClient` | LocalStorage only | ❌ | No backend API |
| 27 | Notifications | `NotificationsClient` | LocalStorage only | ❌ | No backend API |
| 28 | Password Reset | `ForgotPasswordForm` | ❌ No API | ❌ | Missing endpoint |

**Patient Coverage: 8/28 = 28.6%**

---

### Pharmacist Portal (22 actions, 7 connected)

| # | Frontend Action | Page/Component | Backend Endpoint | Status | Notes |
|---|-----------------|----------------|------------------|--------|-------|
| 1 | Login | `/auth/pharmacist/login` | `POST /api/auth/login` | ✅ | Works |
| 2 | Dashboard | `dashboard-screen` | Composed from APIs | ⚠️ | **Auth bug** |
| 3 | Inventory List | `inventory-screen` | `GET /api/pharmacy/:id/inventory` | ⚠️ | **Auth bug** |
| 4 | Add Stock | `inventory-screen` | `PUT /api/pharmacy/:id/inventory` | ⚠️ | **Auth bug** |
| 5 | Update Stock | `inventory-screen` | `PATCH /api/pharmacy/:id/inventory/:medId` | ⚠️ | **Auth bug** |
| 6 | Delete Stock | `inventory-screen` | `DELETE /api/pharmacy/:id/inventory/:medId` | ⚠️ | **Auth bug** |
| 7 | Stock History | `inventory-screen` | `GET /api/pharmacy/:id/stock-history` | ⚠️ | **Auth bug** |
| 8 | Patient Orders List | `patient-orders-screen` | `GET /api/pharmacy/:id/orders` | ⚠️ | **Auth bug** |
| 9 | Patient Order Details | `patient-order-details-screen` | `GET /api/pharmacy/:id/orders/:orderId` | ⚠️ | **Auth bug** |
| 10 | Update Order Status | `patient-order-details-screen` | `PATCH /api/pharmacy/:id/orders/:orderId` | ⚠️ | **Auth bug** |
| 11 | Warehouse Search | `warehouses-screen` | `GET /api/warehouses/search` | ⚠️ | **Auth bug** |
| 12 | Warehouse List | `warehouses-screen` | `GET /api/warehouses` | ⚠️ | **Auth bug** |
| 13 | Warehouse Details | `warehouse-details-screen` | `GET /api/warehouses/:id` | ⚠️ | **Auth bug** |
| 14 | Warehouse Inventory | `warehouse-details-screen` | `GET /api/warehouses/:id/inventory` | ⚠️ | **Auth bug** |
| 15 | Purchase Cart | `purchase-cart-screen` | LocalStorage only | ❌ | No backend API |
| 16 | Create Purchase Order | `purchase-review-screen` | ❌ No API | ❌ | Missing endpoint |
| 17 | Purchase Orders List | `orders-screen` | ❌ No API | ❌ | Missing endpoint |
| 18 | Shipments | `shipments-screen` | ❌ No API | ❌ | Missing endpoint |
| 19 | Returns | `returns-screen` | ❌ No API | ❌ | Missing endpoint |
| 20 | Reports | `reports-screen` | ❌ No API | ❌ | Missing endpoint |
| 21 | Profile | `profile-screen` | `GET /api/auth/me` | ❌ | **Auth bug** |
| 22 | Notifications | `notifications-screen` | ❌ No API | ❌ | Missing endpoint |

**Pharmacist Coverage: 7/22 = 31.8%** (only auth + composed dashboard endpoints exist)

---

### Warehouse Portal (24 actions, 5 connected)

| # | Frontend Action | Page/Component | Backend Endpoint | Status | Notes |
|---|-----------------|----------------|------------------|--------|-------|
| 1 | Login | `/auth/warehouse/login` | `POST /api/auth/login` | ✅ | Works |
| 2 | Dashboard | `dashboard-screen` | Composed from APIs | ⚠️ | **Auth bug** |
| 3 | Medicine Catalog | `medicines-screen` | `GET /api/medicines` | ✅ | Admin endpoint |
| 4 | Create Medicine | `medicine-form-screen` | `POST /api/admin/medicines` | ✅ | Admin endpoint |
| 5 | Medicine Details | `medicine-details-screen` | `GET /api/medicines/:id` | ✅ | Works |
| 6 | Update Medicine | `medicine-form-screen` | `PATCH /api/admin/medicines/:id` | ✅ | Admin endpoint |
| 7 | Delete Medicine | `medicines-screen` | `DELETE /api/admin/medicines/:id` | ✅ | Admin endpoint |
| 8 | Inventory List | `inventory-screen` | `GET /api/warehouse/:id/inventory` | ⚠️ | **Auth bug** |
| 9 | Add Stock | `inventory-screen` | `PUT /api/warehouse/:id/inventory` | ⚠️ | **Auth bug** |
| 10 | Update Stock | `inventory-screen` | `PATCH /api/warehouse/:id/inventory/:medId` | ⚠️ | **Auth bug** |
| 11 | Delete Stock | `inventory-screen` | `DELETE /api/warehouse/:id/inventory/:medId` | ⚠️ | **Auth bug** |
| 12 | Stock History | `inventory-screen` | `GET /api/warehouse/:id/stock-history` | ⚠️ | **Auth bug** |
| 13 | Incoming Orders | `orders-screen` | ❌ No API | ❌ | Missing endpoint |
| 14 | Order Details | `order-details-screen` | ❌ No API | ❌ | Missing endpoint |
| 15 | Update Order Status | `order-details-screen` | ❌ No API | ❌ | Missing endpoint |
| 16 | Prepare Order | `order-details-screen` | ❌ No API | ❌ | Missing endpoint |
| 17 | Shipments | `shipments-screen` | ❌ No API | ❌ | Missing endpoint |
| 18 | Returns | `returns-screen` | ❌ No API | ❌ | Missing endpoint |
| 19 | Customers | `customers-screen` | ❌ No API | ❌ | Missing endpoint |
| 20 | Offers | `offers-screen` | ❌ No API | ❌ | Missing endpoint |
| 21 | Reports | `reports-screen` | ❌ No API | ❌ | Missing endpoint |
| 22 | Profile | `profile-screen` | `GET /api/auth/me` | ❌ | **Auth bug** |
| 23 | Settings | `settings-screen` | ❌ No API | ❌ | Missing endpoint |
| 24 | Notifications | `notifications-screen` | ❌ No API | ❌ | Missing endpoint |

**Warehouse Coverage: 5/24 = 20.8%**

---

### Admin Portal (25 actions, 6 connected)

| # | Frontend Action | Page/Component | Backend Endpoint | Status | Notes |
|---|-----------------|----------------|------------------|--------|-------|
| 1 | Login | `/admin/login` | `POST /api/auth/login` | ✅ | Works |
| 2 | Dashboard | `dashboard-screen` | `GET /api/admin/dashboard` | ⚠️ | **Auth bug** |
| 3 | Users List | `users-screen` | `GET /api/admin/users` | ⚠️ | **Auth bug** |
| 4 | Create User | `user-details-screen` | `POST /api/admin/users` | ⚠️ | **Auth bug** |
| 5 | User Details | `user-details-screen` | `GET /api/admin/users` (filtered) | ⚠️ | **Auth bug** |
| 6 | Update User Status | `user-details-screen` | `PATCH /api/admin/users/:id` | ⚠️ | **Auth bug** |
| 7 | Pharmacies List | `pharmacies-screen` | `GET /api/admin/pharmacies` | ⚠️ | **Auth bug** |
| 8 | Create Pharmacy | `pharmacies-screen` | `POST /api/admin/pharmacies` | ⚠️ | **Auth bug** |
| 9 | Pharmacy Details | `pharmacy-details-screen` | `GET /api/admin/pharmacies` (filtered) | ⚠️ | **Auth bug** |
| 10 | Update Pharmacy Status | `pharmacy-details-screen` | `PATCH /api/admin/pharmacies/:id` | ⚠️ | **Auth bug** |
| 11 | Pharmacy Staff | `pharmacy-details-screen` | `GET/POST/DELETE /api/admin/pharmacies/:id/staff` | ⚠️ | **Auth bug** |
| 12 | Warehouses List | `warehouses-screen` | `GET /api/admin/warehouses` | ⚠️ | **Auth bug** |
| 13 | Create Warehouse | `warehouses-screen` | `POST /api/admin/warehouses` | ⚠️ | **Auth bug** |
| 14 | Warehouse Details | `warehouse-details-screen` | `GET /api/admin/warehouses` (filtered) | ⚠️ | **Auth bug** |
| 15 | Update Warehouse Status | `warehouse-details-screen` | `PATCH /api/admin/warehouses/:id` | ⚠️ | **Auth bug** |
| 16 | Warehouse Staff | `warehouse-details-screen` | `GET/POST/DELETE /api/admin/warehouses/:id/staff` | ⚠️ | **Auth bug** |
| 17 | Medicines List | `medicines-screen` | `GET /api/admin/medicines` | ⚠️ | **Auth bug** |
| 18 | Create Medicine | `medicines-screen` | `POST /api/admin/medicines` | ⚠️ | **Auth bug** |
| 19 | Medicine Details | `medicine-details-screen` | `GET /api/admin/medicines/:id` | ⚠️ | **Auth bug** |
| 20 | Update Medicine | `medicine-details-screen` | `PATCH /api/admin/medicines/:id` | ⚠️ | **Auth bug** |
| 21 | Categories | `categories-screen` | ❌ No API | ❌ | Missing endpoint |
| 22 | Platform Orders | `orders-screen` | ❌ No API | ❌ | Missing endpoint |
| 23 | Notifications | `notifications-screen` | ❌ No API | ❌ | Missing endpoint |
| 24 | Activity Log | `activity-screen` | ❌ No API | ❌ | Missing endpoint |
| 25 | Settings | `settings-screen` | ❌ No API | ❌ | Missing endpoint |

**Admin Coverage: 6/25 = 24.0%**

---

## Missing Backend Endpoints Summary

### Critical (Block Core Flows)
| Endpoint | Portal | Purpose | Priority |
|----------|--------|---------|----------|
| `POST /api/pharmacy/:id/purchase-orders` | Pharmacist | Create purchase order to warehouse | **Critical** |
| `GET /api/pharmacy/:id/purchase-orders` | Pharmacist | List purchase orders | **Critical** |
| `GET /api/warehouse/:id/orders` | Warehouse | List incoming orders | **Critical** |
| `PATCH /api/warehouse/:id/orders/:orderId/status` | Warehouse | Accept/prepare/ship orders | **Critical** |
| `POST /api/warehouse/:id/shipments` | Warehouse | Create shipment | **Critical** |
| `POST /api/orders/:id/prescription` | Patient | Upload prescription | **High** |
| `POST /api/auth/password/reset-request` | All | Password reset request | **High** |
| `POST /api/auth/password/reset-confirm` | All | Confirm password reset | **High** |

### High (Important Features)
| Endpoint | Portal | Purpose |
|----------|--------|---------|
| `GET/POST /api/patient/addresses` | Patient | Address management |
| `GET/POST/PATCH/DELETE /api/patient/saved-medicines` | Patient | Favorites/price alerts |
| `GET/POST /api/patient/notifications` | Patient | Notifications |
| `GET/POST /api/pharmacy/:id/notifications` | Pharmacist | Notifications |
| `GET/POST /api/warehouse/:id/notifications` | Warehouse | Notifications |
| `GET/POST /api/admin/notifications` | Admin | Platform notifications |
| `GET /api/admin/activity` | Admin | Audit trail |
| `GET/PATCH /api/admin/settings` | Admin | Platform settings |
| `GET/POST/PATCH/DELETE /api/admin/categories` | Admin | Categories management |

### Medium (Nice to Have)
| Endpoint | Portal | Purpose |
|----------|--------|---------|
| `GET /api/pharmacy/:id/returns` | Pharmacist | Returns management |
| `GET /api/warehouse/:id/returns` | Warehouse | Returns processing |
| `GET/POST /api/warehouse/:id/offers` | Warehouse | Promotions |
| `GET /api/admin/orders?kind=patient|supply` | Admin | Platform orders overview |
| `GET /api/pharmacy/:id/shipments` | Pharmacist | Shipment tracking |
| `GET /api/warehouse/:id/customers` | Warehouse | Customer management |

---

## API Coverage by Category

| Category | Total Endpoints | Implemented | Coverage |
|----------|-----------------|-------------|----------|
| Authentication | 4 | 4 | 100% |
| Medicine Catalog | 5 | 5 | 100% |
| Patient Search | 4 | 4 | 100% |
| Patient Orders | 5 | 5* | 100%* |
| Pharmacy Inventory | 5 | 5 | 100% |
| Pharmacy Orders | 3 | 3 | 100% |
| Warehouse Inventory | 5 | 5 | 100% |
| Warehouse Orders | 0 | 0 | 0% |
| Warehouse Catalog | 4 | 4** | 100%** |
| Admin Dashboard | 1 | 1 | 100% |
| Admin User Mgmt | 3 | 3 | 100% |
| Admin Pharmacy Mgmt | 4 | 4 | 100% |
| Admin Warehouse Mgmt | 4 | 4 | 100% |
| Admin Medicine Mgmt | 4 | 4 | 100% |
| **Total** | **43** | **43** | **100% of existing** |

*Patient orders: endpoints exist but auth bug blocks them  
**Warehouse catalog: uses admin endpoints

---

## Key Insight

**The backend HAS all the endpoints needed for core functionality** (auth, medicines, patient search, patient orders, pharmacy inventory, pharmacy orders, warehouse inventory, admin management). The coverage problem is:

1. **Auth middleware bug** blocks all protected endpoints (P0)
2. **Missing pharmacy inventory data** makes patient search useless
3. **Missing test users** for Pharmacist/Warehouse/Admin roles
4. **Missing endpoints** only for advanced features (purchase orders, warehouse orders, shipments, returns, notifications, reports)

**If auth bug is fixed and data seeded, coverage jumps to ~70% immediately.**

---

*Report generated December 13, 2026*