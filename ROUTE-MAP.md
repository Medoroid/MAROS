# MARO Route Map

**Version:** 1.0  
**Date:** 2026-12-10  
**Status:** Complete route registry for all portals

---

## Route Conventions

- **Locale:** Arabic (RTL) default, English (LTR) via `/en` prefix (future)
- **Role Prefixes:**
  - `/` — Public patient home
  - `/landing` — Public marketing landing
  - `/auth/{role}/` — Authentication (patient, pharmacist, warehouse)
  - `/patient/` — Patient portal
  - `/pharmacist/` — Pharmacist portal
  - `/warehouse/` — Warehouse portal
  - `/admin/` — Super Admin portal
- **Dynamic Segments:** `[id]`, `[slug]`
- **Route Groups:** `(landing)`, `(auth)`, `(patient)`, `(pharmacist)`, `(warehouse)`, `(admin)`
- **Private Routes:** Require authentication + role match
- **Public Routes:** Home, landing, auth pages, admin login

---

## Complete Route Registry

### 1. Public Home & Landing

| Route | Component | Layout | Auth | Description |
|-------|-----------|--------|------|-------------|
| `/` | `HomePage` (`HomeScreen`) | `(app)` | Public | Patient shopping home: search, active order, categories, nearby pharmacies |
| `/landing` | `LandingPage` | `(landing)` | Public | Marketing landing: hero, platform overview, role selection, FAQ, footer |
| `/en` | `LandingPage` | `(landing)` | Public | English version (future) |

### 2. Authentication

| Route | Component | Layout | Auth | Description |
|-------|-----------|--------|------|-------------|
| `/auth/patient/login` | `PatientLoginPage` | `(auth)` | Public | Patient login form + demo credentials |
| `/auth/patient/register` | `PatientRegisterPage` | `(auth)` | Public | Patient registration (demo) |
| `/auth/patient/forgot-password` | `PatientForgotPasswordPage` | `(auth)` | Public | Password reset request |
| `/auth/patient/reset-password` | `PatientResetPasswordPage` | `(auth)` | Public | Password reset form |
| `/auth/pharmacist/login` | `PharmacistLoginPage` | `(auth)` | Public | Pharmacist login + demo fill |
| `/auth/pharmacist/register` | `PharmacistRegisterPage` | `(auth)` | Public | Pharmacy registration (pending approval) |
| `/auth/pharmacist/forgot-password` | `PharmacistForgotPasswordPage` | `(auth)` | Public | Password reset request |
| `/auth/pharmacist/reset-password` | `PharmacistResetPasswordPage` | `(auth)` | Public | Password reset form |
| `/auth/warehouse/login` | `WarehouseLoginPage` | `(auth)` | Public | Warehouse login |
| `/auth/warehouse/register` | `WarehouseRegisterPage` | `(auth)` | Public | Warehouse registration (pending approval) |
| `/auth/warehouse/forgot-password` | `WarehouseForgotPasswordPage` | `(auth)` | Public | Password reset request |
| `/auth/warehouse/reset-password` | `WarehouseResetPasswordPage` | `(auth)` | Public | Password reset form |
| `/admin/login` | `AdminLoginPage` | `(auth)` | Public | Super Admin login (hidden from landing) |

### 3. Patient Portal (`/patient/*`)

**Layout:** `app/(patient)/layout.jsx` — `PatientShell` with header, bottom nav (mobile), sidebar (desktop)

| Route | Component | Auth | Description |
|-------|-----------|------|-------------|
| `/patient` | `redirect → /patient/dashboard` | Patient | Entry point |
| `/patient/dashboard` | `PatientDashboardPage` | Patient | Welcome, search bar, recent searches, saved meds, nearby pharmacies, notifications, quick actions |
| `/patient/medicines` | `PatientMedicineSearchPage` | Patient | Advanced search: name, ingredient, strength, manufacturer, category, price, availability, form, sort |
| `/patient/medicines/[id]` | `PatientMedicineDetailsPage` | Patient | Full details: images, description, category, availability, price comparison table |
| `/patient/medicines/[id]/pharmacies` | `PatientMedicinePharmaciesPage` | Patient | List of pharmacies with this medicine: price, stock, distance, hours, contact, map |
| `/patient/pharmacies/[id]` | `PatientPharmacyDetailsPage` | Patient | Pharmacy profile, medicines list, prices, hours, map |
| `/patient/saved-medicines` | `PatientSavedMedicinesPage` | Patient | Categorized saved medicines with notes, price alerts, remove action |
| `/patient/search-history` | `PatientSearchHistoryPage` | Patient | Paginated, filterable history with "search again" action |
| `/patient/notifications` | `PatientNotificationsPage` | Patient | Categorized notifications, actions, mark all read |
| `/patient/profile` | `PatientProfilePage` | Patient | View/edit profile, avatar, contact info |
| `/patient/profile/edit` | `PatientEditProfilePage` | Patient | Edit form with validation |
| `/patient/addresses` | `PatientAddressesPage` | Patient | Address list (CRUD) |
| `/patient/addresses/new` | `PatientAddressFormPage` | Patient | Add new address |
| `/patient/addresses/[id]/edit` | `PatientAddressFormPage` | Patient | Edit address |
| `/patient/settings` | `PatientSettingsPage` | Patient | Language, notifications, privacy, demo reset, logout |
| `/patient/help` | `PatientHelpPage` | Patient | FAQ, contact form, chat placeholder, documentation links |

### 4. Pharmacist Portal (`/pharmacist/*`)

**Layout:** `app/pharmacist/layout.jsx` — `PharmacistShell` (existing, enhanced)

| Route | Component | Auth | Description |
|-------|-----------|------|-------------|
| `/pharmacist` | `redirect → /pharmacist/dashboard` | Pharmacist | Entry point |
| `/pharmacist/dashboard` | `PharmacistDashboardPage` | Pharmacist | Metrics, charts, recent orders, searches, recommended offers, awaiting orders, notifications |
| `/pharmacist/inventory` | `PharmacistInventoryPage` | Pharmacist | **NEW** CRUD: table with search, filters, inline edit, add medicine modal, batch tracking, expiry alerts, min stock alerts |
| `/pharmacist/inventory/[id]` | `PharmacistInventoryDetailPage` | Pharmacist | **NEW** Medicine detail: stock levels, batches, movements, price history |
| `/pharmacist/medicines` | `PharmacistMedicineSearchPage` | Pharmacist | Marketplace search (existing, enhanced with "add to inventory") |
| `/pharmacist/compare` | `PharmacistComparePage` | Pharmacist | Multi-warehouse comparison (existing) |
| `/pharmacist/purchase-cart` | `PharmacistPurchaseCartPage` | Pharmacist | Cart for warehouse orders (existing) |
| `/pharmacist/purchase-review` | `PharmacistPurchaseReviewPage` | Pharmacist | Order review before submit (existing) |
| `/pharmacist/orders` | `PharmacistPurchaseOrdersPage` | Pharmacist | Purchase order list with filters (existing) |
| `/pharmacist/orders/[id]` | `PharmacistPurchaseOrderDetailPage` | Pharmacist | Order detail + status actions (existing) |
| `/pharmacist/warehouses` | `PharmacistWarehousesPage` | Pharmacist | Warehouse list (existing) |
| `/pharmacist/warehouses/[id]` | `PharmacistWarehouseDetailPage` | Pharmacist | Warehouse offers (existing) |
| `/pharmacist/suppliers` | `PharmacistSuppliersPage` | Pharmacist | **NEW** Supplier CRM: relationship, history, spend, favorites |
| `/pharmacist/offers` | `PharmacistOffersPage` | Pharmacist | **NEW** Warehouse offers browser: active/expired, filter by medicine/discount/date |
| `/pharmacist/shipments` | `PharmacistShipmentsPage` | Pharmacist | **NEW** Incoming shipments: tracking, receive action, exceptions |
| `/pharmacist/returns` | `PharmacistReturnsPage` | Pharmacist | **NEW** Create/manage returns: select order, items, reason, track status |
| `/pharmacist/reports` | `PharmacistReportsPage` | Pharmacist | **NEW** Inventory value, low stock, expiry, purchase trends, supplier performance, charts, CSV export |
| `/pharmacist/branches` | `PharmacistBranchesPage` | Pharmacist | **NEW** Multi-branch demo: list, switch context |
| `/pharmacist/employees` | `PharmacistEmployeesPage` | Pharmacist | **NEW** Staff list (demo): roles, permissions |
| `/pharmacist/notifications` | `PharmacistNotificationsPage` | Pharmacist | Notifications (existing) |
| `/pharmacist/profile` | `PharmacistProfilePage` | Pharmacist | Pharmacy profile editor (existing) |
| `/pharmacist/patient-orders` | `PharmacistPatientOrdersPage` | Pharmacist | Patient order management (existing) |
| `/pharmacist/patient-orders/[id]` | `PharmacistPatientOrderDetailPage` | Pharmacist | Patient order detail (existing) |
| `/pharmacist/order-success` | `PharmacistOrderSuccessPage` | Pharmacist | Success screen after PO creation (existing) |

### 5. Warehouse Portal (`/warehouse/*`) — **NEW**

**Layout:** `app/warehouse/layout.jsx` — `WarehouseShell` with sidebar, header, breadcrumbs, mobile drawer

| Route | Component | Auth | Description |
|-------|-----------|------|-------------|
| `/warehouse` | `redirect → /warehouse/dashboard` | Warehouse | Entry point |
| `/warehouse/dashboard` | `WarehouseDashboardPage` | Warehouse | KPIs, charts, recent activity, alerts, quick actions |
| `/warehouse/medicines` | `WarehouseCatalogPage` | Warehouse | Master medicine catalog: CRUD, search, filters, categories |
| `/warehouse/medicines/new` | `WarehouseMedicineFormPage` | Warehouse | Add new medicine to catalog |
| `/warehouse/medicines/[id]` | `WarehouseMedicineDetailPage` | Warehouse | Medicine detail: specs, pricing, stock, offers |
| `/warehouse/medicines/[id]/edit` | `WarehouseMedicineFormPage` | Warehouse | Edit medicine |
| `/warehouse/categories` | `WarehouseCategoriesPage` | Warehouse | Category management |
| `/warehouse/inventory` | `WarehouseInventoryPage` | Warehouse | Stock levels: available, reserved, incoming, batches, movements |
| `/warehouse/inventory/batches` | `WarehouseBatchesPage` | Warehouse | Batch tracking: mfg date, exp date, qty, location |
| `/warehouse/inventory/movements` | `WarehouseMovementsPage` | Warehouse | Audit log: in/out/adjustment/transfer with filters |
| `/warehouse/inventory/alerts` | `WarehouseInventoryAlertsPage` | Warehouse | Low stock, expiring, dead stock alerts |
| `/warehouse/pricing` | `WarehousePricingPage` | Warehouse | Price list: cost, sell price, margin, history, bulk tiers |
| `/warehouse/pricing/[id]` | `WarehousePriceDetailPage` | Warehouse | Price history, margin analysis |
| `/warehouse/offers` | `WarehouseOffersPage` | Warehouse | Active offers: CRUD, schedule, archive |
| `/warehouse/offers/new` | `WarehouseOfferFormPage` | Warehouse | Create offer: products, discount, dates, limits |
| `/warehouse/offers/[id]/edit` | `WarehouseOfferFormPage` | Warehouse | Edit offer |
| `/warehouse/offers/scheduled` | `WarehouseScheduledOffersPage` | Warehouse | Future-dated offers |
| `/warehouse/offers/expired` | `WarehouseExpiredOffersPage` | Warehouse | Archived offers |
| `/warehouse/orders` | `WarehouseOrdersPage` | Warehouse | Master order list: filterable by status, pharmacy, date |
| `/warehouse/orders/incoming` | `WarehouseIncomingOrdersPage` | Warehouse | Pending review |
| `/warehouse/orders/accepted` | `WarehouseAcceptedOrdersPage` | Warehouse | Being prepared |
| `/warehouse/orders/ready` | `WarehouseReadyToShipPage` | Warehouse | Packed, awaiting courier |
| `/warehouse/orders/shipped` | `WarehouseShippedOrdersPage` | Warehouse | In transit |
| `/warehouse/orders/delivered` | `WarehouseDeliveredOrdersPage` | Warehouse | Completed |
| `/warehouse/orders/rejected` | `WarehouseRejectedOrdersPage` | Warehouse | With reasons |
| `/warehouse/orders/[id]` | `WarehouseOrderDetailPage` | Warehouse | Order detail: items, pricing, actions (accept/reject/prepare/ship) |
| `/warehouse/shipments` | `WarehouseShipmentsPage` | Warehouse | Master shipment list |
| `/warehouse/shipments/new` | `WarehouseCreateShipmentPage` | Warehouse | Create from accepted order |
| `/warehouse/shipments/in-transit` | `WarehouseInTransitShipmentsPage` | Warehouse | Tracking |
| `/warehouse/shipments/delivered` | `WarehouseDeliveredShipmentsPage` | Warehouse | Confirmed |
| `/warehouse/shipments/exceptions` | `WarehouseShipmentExceptionsPage` | Warehouse | Delayed, lost, damaged |
| `/warehouse/shipments/[id]` | `WarehouseShipmentDetailPage` | Warehouse | Shipment detail: items, tracking, status actions |
| `/warehouse/returns` | `WarehouseReturnsPage` | Warehouse | Master returns list |
| `/warehouse/returns/pending` | `WarehousePendingReturnsPage` | Warehouse | Under review |
| `/warehouse/returns/approved` | `WarehouseApprovedReturnsPage` | Warehouse | Awaiting receipt |
| `/warehouse/returns/received` | `WarehouseReceivedReturnsPage` | Warehouse | Inspected |
| `/warehouse/returns/restocked` | `WarehouseRestockedReturnsPage` | Warehouse | Back in inventory |
| `/warehouse/returns/rejected` | `WarehouseRejectedReturnsPage` | Warehouse | With reasons |
| `/warehouse/returns/[id]` | `WarehouseReturnDetailPage` | Warehouse | Return detail: review, approve/reject, receive, inspect |
| `/warehouse/customers` | `WarehouseCustomersPage` | Warehouse | Pharmacy CRM: list, search, segments, communications |
| `/warehouse/customers/[id]` | `WarehouseCustomerDetailPage` | Warehouse | Pharmacy detail: orders, spend, credit, contact |
| `/warehouse/reports` | `WarehouseReportsPage` | Warehouse | Report dashboard: sales, inventory, profitability, expiry, returns |
| `/warehouse/reports/sales` | `WarehouseSalesReportPage` | Warehouse | Revenue, orders, AOV, trends |
| `/warehouse/reports/inventory` | `WarehouseInventoryReportPage` | Warehouse | Turnover, aging, valuation |
| `/warehouse/reports/profitability` | `WarehouseProfitabilityReportPage` | Warehouse | By medicine, pharmacy, category |
| `/warehouse/reports/expiry` | `WarehouseExpiryReportPage` | Warehouse | Upcoming expiries |
| `/warehouse/reports/returns` | `WarehouseReturnsReportPage` | Warehouse | Rate, reasons, cost |
| `/warehouse/reports/custom` | `WarehouseCustomReportPage` | Warehouse | Builder: date range, filters, export |
| `/warehouse/settings` | `WarehouseSettingsPage` | Warehouse | Profile, branches, users, notifications, integration |
| `/warehouse/settings/profile` | `WarehouseProfileSettingsPage` | Warehouse | Name, logo, address, contact, license |
| `/warehouse/settings/branches` | `WarehouseBranchesSettingsPage` | Warehouse | Multi-location management |
| `/warehouse/settings/users` | `WarehouseUsersSettingsPage` | Warehouse | Staff accounts (demo) |
| `/warehouse/settings/notifications` | `WarehouseNotificationSettingsPage` | Warehouse | Email/SMS preferences |
| `/warehouse/settings/integration` | `WarehouseIntegrationSettingsPage` | Warehouse | API keys (placeholder) |

### 6. Super Admin Portal (`/admin/*`) — **NEW**

**Layout:** `app/admin/layout.jsx` — `AdminShell` with sidebar, header, global search, breadcrumbs

| Route | Component | Auth | Description |
|-------|-----------|------|-------------|
| `/admin` | `redirect → /admin/dashboard` | Admin | Entry point |
| `/admin/dashboard` | `AdminDashboardPage` | Admin | Platform KPIs: users, pharmacies, warehouses, orders, revenue, growth charts |
| `/admin/users` | `AdminUsersPage` | Admin | All users table: search, filter by role/status, actions |
| `/admin/users/[id]` | `AdminUserDetailPage` | Admin | User detail: profile, activity, orders, impersonate |
| `/admin/users/new` | `AdminUserFormPage` | Admin | Invite new user (admin only) |
| `/admin/pharmacies` | `AdminPharmaciesPage` | Admin | All pharmacies: search, filter, status, actions |
| `/admin/pharmacies/pending` | `AdminPendingPharmaciesPage` | Admin | Approval queue with documents |
| `/admin/pharmacies/active` | `AdminActivePharmaciesPage` | Admin | Manage active: suspend, reactivate |
| `/admin/pharmacies/suspended` | `AdminSuspendedPharmaciesPage` | Admin | Reactivate suspended |
| `/admin/pharmacies/[id]` | `AdminPharmacyDetailPage` | Admin | Pharmacy detail: license, owner, orders, inventory, activity |
| `/admin/warehouses` | `AdminWarehousesPage` | Admin | All warehouses: search, filter, status |
| `/admin/warehouses/pending` | `AdminPendingWarehousesPage` | Admin | Approval queue |
| `/admin/warehouses/active` | `AdminActiveWarehousesPage` | Admin | Manage active |
| `/admin/warehouses/suspended` | `AdminSuspendedWarehousesPage` | Admin | Reactivate |
| `/admin/warehouses/[id]` | `AdminWarehouseDetailPage` | Admin | Warehouse detail: license, owner, pharmacies, orders, activity |
| `/admin/approvals` | `AdminApprovalsPage` | Admin | Unified approval queue: pharmacies + warehouses |
| `/admin/approvals/history` | `AdminApprovalHistoryPage` | Admin | Approved/rejected log |
| `/admin/medicines` | `AdminMedicinesPage` | Admin | Global catalog: CRUD, search, filters, duplicates |
| `/admin/medicines/new` | `AdminMedicineFormPage` | Admin | Add medicine |
| `/admin/medicines/[id]/edit` | `AdminMedicineFormPage` | Admin | Edit medicine |
| `/admin/medicines/categories` | `AdminCategoriesPage` | Admin | Category hierarchy |
| `/admin/medicines/ingredients` | `AdminIngredientsPage` | Admin | Active ingredients master |
| `/admin/medicines/manufacturers` | `AdminManufacturersPage` | Admin | Manufacturers master |
| `/admin/medicines/forms` | `AdminDosageFormsPage` | Admin | Dosage forms master |
| `/admin/medicines/strengths` | `AdminStrengthsPage` | Admin | Strengths master |
| `/admin/medicines/duplicates` | `AdminDuplicatesPage` | Admin | Detection + merge tool |
| `/admin/orders` | `AdminPlatformOrdersPage` | Admin | Cross-portal orders: filter by pharmacy, warehouse, status, date |
| `/admin/orders/[id]` | `AdminOrderDetailPage` | Admin | Order detail with full context |
| `/admin/offers` | `AdminPlatformOffersPage` | Admin | All warehouse offers: active, expired, violations |
| `/admin/offers/active` | `AdminActiveOffersPage` | Admin | Currently running |
| `/admin/offers/expired` | `AdminExpiredOffersPage` | Admin | History |
| `/admin/offers/violations` | `AdminViolationOffersPage` | Admin | Flagged offers |
| `/admin/analytics` | `AdminAnalyticsPage` | Admin | Analytics dashboard |
| `/admin/analytics/users` | `AdminUserAnalyticsPage` | Admin | Growth, retention, roles |
| `/admin/analytics/pharmacies` | `AdminPharmacyAnalyticsPage` | Admin | Onboarding, activity, churn |
| `/admin/analytics/warehouses` | `AdminWarehouseAnalyticsPage` | Admin | Coverage, performance |
| `/admin/analytics/orders` | `AdminOrderAnalyticsPage` | Admin | Volume, value, completion |
| `/admin/analytics/medicines` | `AdminMedicineAnalyticsPage` | Admin | Top searched, sold, gaps |
| `/admin/analytics/revenue` | `AdminRevenueAnalyticsPage` | Admin | Platform fees (mock) |
| `/admin/analytics/custom` | `AdminCustomAnalyticsPage` | Admin | Builder |
| `/admin/activity-logs` | `AdminActivityLogsPage` | Admin | Paginated audit trail: user, action, entity, old/new, timestamp |
| `/admin/activity-logs/[id]` | `AdminActivityLogDetailPage` | Admin | Log detail |
| `/admin/settings` | `AdminSettingsPage` | Admin | Platform configuration |
| `/admin/settings/platform` | `AdminPlatformSettingsPage` | Admin | Name, logo, contact, terms |
| `/admin/settings/roles` | `AdminRolesSettingsPage` | Admin | Permission matrix (view) |
| `/admin/settings/notifications` | `AdminNotificationSettingsPage` | Admin | Templates, channels |
| `/admin/settings/ui` | `AdminUISettingsPage` | Admin | Theme, language defaults |
| `/admin/settings/features` | `AdminFeatureFlagsPage` | Admin | Module toggles |
| `/admin/settings/demo` | `AdminDemoSettingsPage` | Admin | Reset all, seed options |

---

## Route Groups Structure (Next.js App Router)

```
app/
├── layout.js                       # Root layout: html/body, fonts, providers
├── (app)/
│   └── page.jsx                    # / — patient shopping home (HomeScreen)
├── (landing)/
│   ├── layout.jsx                  # landing metadata only
│   └── landing/page.jsx            # /landing — marketing landing
├── (auth)/
│   ├── layout.jsx
│   ├── patient/
│   │   ├── login/page.jsx
│   │   ├── register/page.jsx
│   │   ├── forgot-password/page.jsx
│   │   └── reset-password/page.jsx
│   ├── pharmacist/
│   │   ├── login/page.jsx
│   │   ├── register/page.jsx
│   │   ├── forgot-password/page.jsx
│   │   └── reset-password/page.jsx
│   ├── warehouse/
│   │   ├── login/page.jsx
│   │   ├── register/page.jsx
│   │   ├── forgot-password/page.jsx
│   │   └── reset-password/page.jsx
│   └── admin/
│       └── login/page.jsx
├── (patient)/
│   ├── layout.jsx                  # PatientShell
│   ├── dashboard/page.jsx
│   ├── medicines/
│   │   ├── page.jsx
│   │   └── [id]/
│   │       ├── page.jsx
│   │       └── pharmacies/page.jsx
│   ├── pharmacies/
│   │   └── [id]/page.jsx
│   ├── saved-medicines/page.jsx
│   ├── search-history/page.jsx
│   ├── notifications/page.jsx
│   ├── profile/
│   │   ├── page.jsx
│   │   └── edit/page.jsx
│   ├── addresses/
│   │   ├── page.jsx
│   │   ├── new/page.jsx
│   │   └── [id]/edit/page.jsx
│   ├── settings/page.jsx
│   └── help/page.jsx
├── pharmacist/                     # Existing, enhanced
│   ├── layout.jsx                  # PharmacistShell
│   ├── page.jsx                    # redirect
│   ├── login/page.jsx              # Keep existing
│   ├── forgot-password/page.jsx
│   ├── dashboard/page.jsx
│   ├── inventory/
│   │   ├── page.jsx
│   │   └── [id]/page.jsx
│   ├── medicines/page.jsx
│   ├── compare/page.jsx
│   ├── purchase-cart/page.jsx
│   ├── purchase-review/page.jsx
│   ├── orders/
│   │   ├── page.jsx
│   │   └── [id]/page.jsx
│   ├── warehouses/
│   │   ├── page.jsx
│   │   └── [id]/page.jsx
│   ├── suppliers/page.jsx
│   ├── offers/page.jsx
│   ├── shipments/page.jsx
│   ├── returns/page.jsx
│   ├── reports/page.jsx
│   ├── branches/page.jsx
│   ├── employees/page.jsx
│   ├── notifications/page.jsx
│   ├── profile/page.jsx
│   ├── patient-orders/
│   │   ├── page.jsx
│   │   └── [id]/page.jsx
│   └── order-success/page.jsx
├── warehouse/                      # NEW
│   ├── layout.jsx                  # WarehouseShell
│   ├── page.jsx                    # redirect
│   ├── dashboard/page.jsx
│   ├── medicines/
│   │   ├── page.jsx
│   │   ├── new/page.jsx
│   │   ├── [id]/
│   │   │   ├── page.jsx
│   │   │   └── edit/page.jsx
│   ├── categories/page.jsx
│   ├── inventory/
│   │   ├── page.jsx
│   │   ├── batches/page.jsx
│   │   ├── movements/page.jsx
│   │   └── alerts/page.jsx
│   ├── pricing/
│   │   ├── page.jsx
│   │   └── [id]/page.jsx
│   ├── offers/
│   │   ├── page.jsx
│   │   ├── new/page.jsx
│   │   ├── [id]/edit/page.jsx
│   │   ├── scheduled/page.jsx
│   │   └── expired/page.jsx
│   ├── orders/
│   │   ├── page.jsx
│   │   ├── incoming/page.jsx
│   │   ├── accepted/page.jsx
│   │   ├── ready/page.jsx
│   │   ├── shipped/page.jsx
│   │   ├── delivered/page.jsx
│   │   ├── rejected/page.jsx
│   │   └── [id]/page.jsx
│   ├── shipments/
│   │   ├── page.jsx
│   │   ├── new/page.jsx
│   │   ├── in-transit/page.jsx
│   │   ├── delivered/page.jsx
│   │   ├── exceptions/page.jsx
│   │   └── [id]/page.jsx
│   ├── returns/
│   │   ├── page.jsx
│   │   ├── pending/page.jsx
│   │   ├── approved/page.jsx
│   │   ├── received/page.jsx
│   │   ├── restocked/page.jsx
│   │   ├── rejected/page.jsx
│   │   └── [id]/page.jsx
│   ├── customers/
│   │   ├── page.jsx
│   │   └── [id]/page.jsx
│   ├── reports/
│   │   ├── page.jsx
│   │   ├── sales/page.jsx
│   │   ├── inventory/page.jsx
│   │   ├── profitability/page.jsx
│   │   ├── expiry/page.jsx
│   │   ├── returns/page.jsx
│   │   └── custom/page.jsx
│   └── settings/
│       ├── page.jsx
│       ├── profile/page.jsx
│       ├── branches/page.jsx
│       ├── users/page.jsx
│       ├── notifications/page.jsx
│       └── integration/page.jsx
└── admin/                          # NEW
    ├── layout.jsx                  # AdminShell
    ├── page.jsx                    # redirect
    ├── dashboard/page.jsx
    ├── users/
    │   ├── page.jsx
    │   ├── [id]/page.jsx
    │   └── new/page.jsx
    ├── pharmacies/
    │   ├── page.jsx
    │   ├── pending/page.jsx
    │   ├── active/page.jsx
    │   ├── suspended/page.jsx
    │   └── [id]/page.jsx
    ├── warehouses/
    │   ├── page.jsx
    │   ├── pending/page.jsx
    │   ├── active/page.jsx
    │   ├── suspended/page.jsx
    │   └── [id]/page.jsx
    ├── approvals/
    │   ├── page.jsx
    │   └── history/page.jsx
    ├── medicines/
    │   ├── page.jsx
    │   ├── new/page.jsx
    │   ├── [id]/edit/page.jsx
    │   ├── categories/page.jsx
    │   ├── ingredients/page.jsx
    │   ├── manufacturers/page.jsx
    │   ├── forms/page.jsx
    │   ├── strengths/page.jsx
    │   └── duplicates/page.jsx
    ├── orders/
    │   ├── page.jsx
    │   └── [id]/page.jsx
    ├── offers/
    │   ├── page.jsx
    │   ├── active/page.jsx
    │   ├── expired/page.jsx
    │   └── violations/page.jsx
    ├── analytics/
    │   ├── page.jsx
    │   ├── users/page.jsx
    │   ├── pharmacies/page.jsx
    │   ├── warehouses/page.jsx
    │   ├── orders/page.jsx
    │   ├── medicines/page.jsx
    │   ├── revenue/page.jsx
    │   └── custom/page.jsx
    ├── activity-logs/
    │   ├── page.jsx
    │   └── [id]/page.jsx
    └── settings/
        ├── page.jsx
        ├── platform/page.jsx
        ├── roles/page.jsx
        ├── notifications/page.jsx
        ├── ui/page.jsx
        ├── features/page.jsx
        └── demo/page.jsx
```

---

## Navigation Maps

### Patient Portal Navigation
```
PatientShell
├── Header: Logo, Search (global), Notifications, User Menu
├── Mobile Bottom Nav: Dashboard, Search, Saved, Notifications, Profile
├── Desktop Sidebar: Dashboard, Medicines, Saved, Pharmacies, History, Notifications, Profile, Settings, Help
└── Breadcrumbs: Auto-generated
```

### Pharmacist Portal Navigation (Existing + New)
```
PharmacistShell
├── Header: Logo, Patient Orders badge, Notifications, User Menu
├── Mobile Bottom Nav: Dashboard, Cart, Orders, Patient Orders
├── Desktop Sidebar:
│   ├── Dashboard
│   ├── Patient Orders
│   ├── Medicines (Marketplace)
│   ├── Inventory (NEW)
│   ├── Compare
│   ├── Purchase Cart
│   ├── Orders
│   ├── Warehouses
│   ├── Suppliers (NEW)
│   ├── Offers (NEW)
│   ├── Shipments (NEW)
│   ├── Returns (NEW)
│   ├── Reports (NEW)
│   ├── Branches (NEW)
│   ├── Employees (NEW)
│   ├── Notifications
│   └── Profile
└── Breadcrumbs: Auto-generated
```

### Warehouse Portal Navigation
```
WarehouseShell
├── Header: Warehouse Name, Global Search, Notifications, Quick Actions, User Menu
├── Mobile Drawer: All sections
├── Desktop Sidebar:
│   ├── Dashboard
│   ├── Medicines
│   │   ├── Catalog
│   │   └── Categories
│   ├── Inventory
│   │   ├── Stock Levels
│   │   ├── Batches
│   │   ├── Movements
│   │   └── Alerts
│   ├── Pricing
│   ├── Offers
│   │   ├── Active
│   │   ├── Scheduled
│   │   └── Expired
│   ├── Orders
│   │   ├── Incoming
│   │   ├── Accepted
│   │   ├── Ready to Ship
│   │   ├── Shipped
│   │   ├── Delivered
│   │   └── Rejected
│   ├── Shipments
│   │   ├── Create
│   │   ├── In Transit
│   │   ├── Delivered
│   │   └── Exceptions
│   ├── Returns
│   │   ├── Pending
│   │   ├── Approved
│   │   ├── Received
│   │   ├── Restocked
│   │   └── Rejected
│   ├── Customers
│   ├── Reports
│   │   ├── Sales
│   │   ├── Inventory
│   │   ├── Profitability
│   │   ├── Expiry
│   │   ├── Returns
│   │   └── Custom
│   └── Settings
│       ├── Profile
│       ├── Branches
│       ├── Users
│       ├── Notifications
│       └── Integration
└── Breadcrumbs: Auto-generated
```

### Admin Portal Navigation
```
AdminShell
├── Header: MARO Admin, Global Search, Notifications, Admin Profile
├── Desktop Sidebar:
│   ├── Dashboard
│   ├── User Management
│   │   ├── All Users
│   │   ├── Patients
│   │   ├── Pharmacists
│   │   ├── Warehouses
│   │   └── Admins
│   ├── Pharmacy Management
│   │   ├── All
│   │   ├── Pending
│   │   ├── Active
│   │   └── Suspended
│   ├── Warehouse Management
│   │   ├── All
│   │   ├── Pending
│   │   ├── Active
│   │   └── Suspended
│   ├── Approvals
│   │   ├── Queue
│   │   └── History
│   ├── Medicine Catalog
│   │   ├── All Medicines
│   │   ├── Categories
│   │   ├── Ingredients
│   │   ├── Manufacturers
│   │   ├── Forms
│   │   ├── Strengths
│   │   └── Duplicates
│   ├── Platform Orders
│   ├── Platform Offers
│   │   ├── Active
│   │   ├── Expired
│   │   └── Violations
│   ├── Analytics
│   │   ├── Users
│   │   ├── Pharmacies
│   │   ├── Warehouses
│   │   ├── Orders
│   │   ├── Medicines
│   │   ├── Revenue
│   │   └── Custom
│   ├── Activity Logs
│   └── Settings
│       ├── Platform
│       ├── Roles
│       ├── Notifications
│       ├── UI
│       ├── Features
│       └── Demo
└── Breadcrumbs: Auto-generated
```

---

## Route Protection Matrix

| Route Pattern | Required Role | Middleware Check | Client Guard |
|---------------|---------------|------------------|--------------|
| `/` | — | — | — |
| `/auth/**` | — | — | Redirect if authenticated |
| `/patient/**` | `patient` | ✅ | ✅ |
| `/pharmacist/**` | `pharmacist` | ✅ | ✅ |
| `/warehouse/**` | `warehouse` | ✅ | ✅ |
| `/admin/**` | `admin` | ✅ | ✅ |

**Middleware Logic (`middleware.js`):**
```javascript
const roleRoutes = {
  '/patient': 'patient',
  '/pharmacist': 'pharmacist',
  '/warehouse': 'warehouse',
  '/admin': 'admin',
}

export function middleware(request) {
  const pathname = request.nextUrl.pathname
  for (const [prefix, role] of Object.entries(roleRoutes)) {
    if (pathname.startsWith(prefix)) {
      const session = getSessionFromCookie(request) // or header
      if (!session || session.role !== role) {
        return NextResponse.redirect(new URL(`/auth/${role}/login?redirect=${pathname}`, request.url))
      }
    }
  }
  return NextResponse.next()
}
```

---

## Route Parameters Reference

| Parameter | Used In | Type | Validation |
|-----------|---------|------|------------|
| `[id]` (medicine) | `/patient/medicines/[id]`, `/pharmacist/medicines/[id]`, `/warehouse/medicines/[id]`, `/admin/medicines/[id]` | String (UUID or slug) | Exists in catalog |
| `[id]` (pharmacy) | `/patient/pharmacies/[id]`, `/pharmacist/warehouses/[id]`, `/admin/pharmacies/[id]` | String | Exists in registry |
| `[id]` (warehouse) | `/pharmacist/warehouses/[id]`, `/warehouse/warehouses/[id]`, `/admin/warehouses/[id]` | String | Exists in registry |
| `[id]` (order) | `/patient/orders/[id]`, `/pharmacist/orders/[id]`, `/warehouse/orders/[id]`, `/admin/orders/[id]` | String | Exists in orders |
| `[id]` (shipment) | `/pharmacist/shipments/[id]`, `/warehouse/shipments/[id]` | String | Exists in shipments |
| `[id]` (return) | `/pharmacist/returns/[id]`, `/warehouse/returns/[id]` | String | Exists in returns |
| `[id]` (user) | `/admin/users/[id]` | String | Exists in users |
| `[id]` (customer) | `/warehouse/customers/[id]` | String | Exists in pharmacies |

---

## Redirect Rules

| From | To | Condition |
|------|----|-----------|
| `/` | `/patient/dashboard` | If authenticated as patient |
| `/` | `/pharmacist/dashboard` | If authenticated as pharmacist |
| `/` | `/warehouse/dashboard` | If authenticated as warehouse |
| `/` | `/admin/dashboard` | If authenticated as admin |
| `/pharmacist` | `/pharmacist/dashboard` | Always |
| `/warehouse` | `/warehouse/dashboard` | Always |
| `/admin` | `/admin/dashboard` | Always |
| `/patient` | `/patient/dashboard` | Always |
| `/auth/*/login` | `/patient/dashboard` | After patient login |
| `/auth/*/login` | `/pharmacist/dashboard` | After pharmacist login |
| `/auth/*/login` | `/warehouse/dashboard` | After warehouse login |
| `/admin/login` | `/admin/dashboard` | After admin login |
| `/patient/medicines/[id]` | `/patient/medicines` | If medicine not found |
| `/pharmacist/inventory/[id]` | `/pharmacist/inventory` | If item not found |
| `/warehouse/medicines/[id]` | `/warehouse/medicines` | If medicine not found |
| `/admin/pharmacies/[id]` | `/admin/pharmacies` | If pharmacy not found |

---

## SEO & Metadata

| Route | Title | Description | Robots |
|-------|-------|-------------|--------|
| `/` | MARO — منصة الأدوية المتكاملة | ربط المرضى والصيدليات والمخازن في منظومة رقمية واحدة | index, follow |
| `/auth/**` | تسجيل الدخول — MARO | دخول الحساب التجريبي | noindex, nofollow |
| `/patient/**` | لوحة المريض — MARO | إدارة بحث الأدوية والحفظ والإشعارات | noindex, nofollow |
| `/pharmacist/**` | بوابة الصيدلي — MARO | إدارة المخزون والتوريد من المخازن | noindex, nofollow |
| `/warehouse/**` | بوابة المخزن — MARO | إدارة الكتالوج والمخزون والطلبات | noindex, nofollow |
| `/admin/**` | لوحة الإدارة — MARO | إدارة المنصة والمستخدمين والاعتمادات | noindex, nofollow |

---

## Route Count Summary

| Portal | Static Routes | Dynamic Routes | Total |
|--------|---------------|----------------|-------|
| Landing | 1 | 0 | 1 |
| Auth | 13 | 0 | 13 |
| Patient | 14 | 4 | 18 |
| Pharmacist | 22 | 3 | 25 |
| Warehouse | 38 | 12 | 50 |
| Admin | 32 | 8 | 40 |
| **Total** | **120** | **27** | **147** |

---

## Implementation Priority

1. **Phase 1:** Landing + Auth routes (14 routes)
2. **Phase 2:** Patient portal completion (18 routes)
3. **Phase 3:** Pharmacist portal completion (25 routes)
4. **Phase 4:** Warehouse portal (50 routes)
5. **Phase 5:** Admin portal (40 routes)

**Total: 147 routes** — All documented, ready for implementation.