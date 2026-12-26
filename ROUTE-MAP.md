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

> **تحديث الجرد:** يوجد 104 مسار صفحة فعليًا في app. من صفوف السجل السابق 60 موجودة و99 غير موجودة بالاسم نفسه. الوسم Planned / Naming mismatch يحتاج مراجعة قبل اعتماد المسار.

## Complete Route Registry

### 1. Public Home & Landing

| Route | Component | Layout | Auth | Description |
|-------|-----------|--------|------|-------------|
| `/` | `HomePage` (`HomeScreen`) | `(app)` | Public | Patient shopping home: search, active order, categories, nearby pharmacies · **Implemented** |
| `/landing` | `LandingPage` | `(landing)` | Public | Marketing landing: hero, platform overview, role selection, FAQ, footer · **Implemented** |
| `/en` | `LandingPage` | `(landing)` | Public | English version (future) · **Planned / Naming mismatch** |

### 2. Authentication

| Route | Component | Layout | Auth | Description |
|-------|-----------|--------|------|-------------|
| `/auth/patient/login` | `PatientLoginPage` | `(auth)` | Public | Patient login form + demo credentials · **Implemented** |
| `/auth/patient/register` | `PatientRegisterPage` | `(auth)` | Public | Patient registration (demo) · **Implemented** |
| `/auth/patient/forgot-password` | `PatientForgotPasswordPage` | `(auth)` | Public | Password reset request · **Implemented** |
| `/auth/patient/reset-password` | `PatientResetPasswordPage` | `(auth)` | Public | Password reset form · **Planned / Naming mismatch** |
| `/auth/pharmacist/login` | `PharmacistLoginPage` | `(auth)` | Public | Pharmacist login + demo fill · **Implemented** |
| `/auth/pharmacist/register` | `PharmacistRegisterPage` | `(auth)` | Public | Pharmacy registration (pending approval) · **Planned / Naming mismatch** |
| `/auth/pharmacist/forgot-password` | `PharmacistForgotPasswordPage` | `(auth)` | Public | Password reset request · **Planned / Naming mismatch** |
| `/auth/pharmacist/reset-password` | `PharmacistResetPasswordPage` | `(auth)` | Public | Password reset form · **Planned / Naming mismatch** |
| `/auth/warehouse/login` | `WarehouseLoginPage` | `(auth)` | Public | Warehouse login · **Implemented** |
| `/auth/warehouse/register` | `WarehouseRegisterPage` | `(auth)` | Public | Warehouse registration (pending approval) · **Planned / Naming mismatch** |
| `/auth/warehouse/forgot-password` | `WarehouseForgotPasswordPage` | `(auth)` | Public | Password reset request · **Planned / Naming mismatch** |
| `/auth/warehouse/reset-password` | `WarehouseResetPasswordPage` | `(auth)` | Public | Password reset form · **Planned / Naming mismatch** |
| `/admin/login` | `AdminLoginPage` | `(auth)` | Public | Super Admin login (hidden from landing) · **Implemented** |

### 3. Patient Portal (`/patient/*`)

**Layout:** `app/(patient)/layout.jsx` — `PatientShell` with header, bottom nav (mobile), sidebar (desktop)

| Route | Component | Auth | Description |
|-------|-----------|------|-------------|
| `/patient` | `redirect → /patient/dashboard` | Patient | Entry point · **Implemented** |
| `/patient/dashboard` | `PatientDashboardPage` | Patient | Welcome, search bar, recent searches, saved meds, nearby pharmacies, notifications, quick actions · **Implemented** |
| `/patient/medicines` | `PatientMedicineSearchPage` | Patient | Advanced search: name, ingredient, strength, manufacturer, category, price, availability, form, sort · **Implemented** |
| `/patient/medicines/[id]` | `PatientMedicineDetailsPage` | Patient | Full details: images, description, category, availability, price comparison table · **Implemented** |
| `/patient/medicines/[id]/pharmacies` | `PatientMedicinePharmaciesPage` | Patient | List of pharmacies with this medicine: price, stock, distance, hours, contact, map · **Implemented** |
| `/patient/pharmacies/[id]` | `PatientPharmacyDetailsPage` | Patient | Pharmacy profile, medicines list, prices, hours, map · **Implemented** |
| `/patient/saved-medicines` | `PatientSavedMedicinesPage` | Patient | Categorized saved medicines with notes, price alerts, remove action · **Implemented** |
| `/patient/search-history` | `PatientSearchHistoryPage` | Patient | Paginated, filterable history with "search again" action · **Implemented** |
| `/patient/notifications` | `PatientNotificationsPage` | Patient | Categorized notifications, actions, mark all read · **Implemented** |
| `/patient/profile` | `PatientProfilePage` | Patient | View/edit profile, avatar, contact info · **Implemented** |
| `/patient/profile/edit` | `PatientEditProfilePage` | Patient | Edit form with validation · **Planned / Naming mismatch** |
| `/patient/addresses` | `PatientAddressesPage` | Patient | Address list (CRUD) · **Implemented** |
| `/patient/addresses/new` | `PatientAddressFormPage` | Patient | Add new address · **Implemented** |
| `/patient/addresses/[id]/edit` | `PatientAddressFormPage` | Patient | Edit address · **Implemented** |
| `/patient/settings` | `PatientSettingsPage` | Patient | Language, notifications, privacy, demo reset, logout · **Implemented** |
| `/patient/help` | `PatientHelpPage` | Patient | FAQ, contact form, chat placeholder, documentation links · **Implemented** |

### 4. Pharmacist Portal (`/pharmacist/*`)

**Layout:** `app/pharmacist/layout.jsx` — `PharmacistShell` (existing, enhanced)

| Route | Component | Auth | Description |
|-------|-----------|------|-------------|
| `/pharmacist` | `redirect → /pharmacist/dashboard` | Pharmacist | Entry point · **Implemented** |
| `/pharmacist/dashboard` | `PharmacistDashboardPage` | Pharmacist | Metrics, charts, recent orders, searches, recommended offers, awaiting orders, notifications · **Implemented** |
| `/pharmacist/inventory` | `PharmacistInventoryPage` | Pharmacist | **NEW** CRUD: table with search, filters, inline edit, add medicine modal, batch tracking, expiry alerts, min stock alerts · **Planned / Naming mismatch** |
| `/pharmacist/inventory/[id]` | `PharmacistInventoryDetailPage` | Pharmacist | **NEW** Medicine detail: stock levels, batches, movements, price history · **Planned / Naming mismatch** |
| `/pharmacist/medicines` | `PharmacistMedicineSearchPage` | Pharmacist | Marketplace search (existing, enhanced with "add to inventory") · **Implemented** |
| `/pharmacist/compare` | `PharmacistComparePage` | Pharmacist | Multi-warehouse comparison (existing) · **Implemented** |
| `/pharmacist/purchase-cart` | `PharmacistPurchaseCartPage` | Pharmacist | Cart for warehouse orders (existing) · **Implemented** |
| `/pharmacist/purchase-review` | `PharmacistPurchaseReviewPage` | Pharmacist | Order review before submit (existing) · **Planned / Naming mismatch** |
| `/pharmacist/orders` | `PharmacistPurchaseOrdersPage` | Pharmacist | Purchase order list with filters (existing) · **Implemented** |
| `/pharmacist/orders/[id]` | `PharmacistPurchaseOrderDetailPage` | Pharmacist | Order detail + status actions (existing) · **Implemented** |
| `/pharmacist/warehouses` | `PharmacistWarehousesPage` | Pharmacist | Warehouse list (existing) · **Implemented** |
| `/pharmacist/warehouses/[id]` | `PharmacistWarehouseDetailPage` | Pharmacist | Warehouse offers (existing) · **Implemented** |
| `/pharmacist/suppliers` | `PharmacistSuppliersPage` | Pharmacist | **NEW** Supplier CRM: relationship, history, spend, favorites · **Planned / Naming mismatch** |
| `/pharmacist/offers` | `PharmacistOffersPage` | Pharmacist | **NEW** Warehouse offers browser: active/expired, filter by medicine/discount/date · **Planned / Naming mismatch** |
| `/pharmacist/shipments` | `PharmacistShipmentsPage` | Pharmacist | **NEW** Incoming shipments: tracking, receive action, exceptions · **Planned / Naming mismatch** |
| `/pharmacist/returns` | `PharmacistReturnsPage` | Pharmacist | **NEW** Create/manage returns: select order, items, reason, track status · **Planned / Naming mismatch** |
| `/pharmacist/reports` | `PharmacistReportsPage` | Pharmacist | **NEW** Inventory value, low stock, expiry, purchase trends, supplier performance, charts, CSV export · **Planned / Naming mismatch** |
| `/pharmacist/branches` | `PharmacistBranchesPage` | Pharmacist | **NEW** Multi-branch demo: list, switch context · **Planned / Naming mismatch** |
| `/pharmacist/employees` | `PharmacistEmployeesPage` | Pharmacist | **NEW** Staff list (demo): roles, permissions · **Planned / Naming mismatch** |
| `/pharmacist/notifications` | `PharmacistNotificationsPage` | Pharmacist | Notifications (existing) · **Implemented** |
| `/pharmacist/profile` | `PharmacistProfilePage` | Pharmacist | Pharmacy profile editor (existing) · **Implemented** |
| `/pharmacist/patient-orders` | `PharmacistPatientOrdersPage` | Pharmacist | Patient order management (existing) · **Implemented** |
| `/pharmacist/patient-orders/[id]` | `PharmacistPatientOrderDetailPage` | Pharmacist | Patient order detail (existing) · **Implemented** |
| `/pharmacist/order-success` | `PharmacistOrderSuccessPage` | Pharmacist | Success screen after PO creation (existing) · **Planned / Naming mismatch** |

### 5. Warehouse Portal (`/warehouse/*`) — **NEW**

**Layout:** `app/warehouse/layout.jsx` — `WarehouseShell` with sidebar, header, breadcrumbs, mobile drawer

| Route | Component | Auth | Description |
|-------|-----------|------|-------------|
| `/warehouse` | `redirect → /warehouse/dashboard` | Warehouse | Entry point · **Implemented** |
| `/warehouse/dashboard` | `WarehouseDashboardPage` | Warehouse | KPIs, charts, recent activity, alerts, quick actions · **Implemented** |
| `/warehouse/medicines` | `WarehouseCatalogPage` | Warehouse | Master medicine catalog: CRUD, search, filters, categories · **Implemented** |
| `/warehouse/medicines/new` | `WarehouseMedicineFormPage` | Warehouse | Add new medicine to catalog · **Implemented** |
| `/warehouse/medicines/[id]` | `WarehouseMedicineDetailPage` | Warehouse | Medicine detail: specs, pricing, stock, offers · **Implemented** |
| `/warehouse/medicines/[id]/edit` | `WarehouseMedicineFormPage` | Warehouse | Edit medicine · **Implemented** |
| `/warehouse/categories` | `WarehouseCategoriesPage` | Warehouse | Category management · **Planned / Naming mismatch** |
| `/warehouse/inventory` | `WarehouseInventoryPage` | Warehouse | Stock levels: available, reserved, incoming, batches, movements · **Implemented** |
| `/warehouse/inventory/batches` | `WarehouseBatchesPage` | Warehouse | Batch tracking: mfg date, exp date, qty, location · **Planned / Naming mismatch** |
| `/warehouse/inventory/movements` | `WarehouseMovementsPage` | Warehouse | Audit log: in/out/adjustment/transfer with filters · **Planned / Naming mismatch** |
| `/warehouse/inventory/alerts` | `WarehouseInventoryAlertsPage` | Warehouse | Low stock, expiring, dead stock alerts · **Planned / Naming mismatch** |
| `/warehouse/pricing` | `WarehousePricingPage` | Warehouse | Price list: cost, sell price, margin, history, bulk tiers · **Planned / Naming mismatch** |
| `/warehouse/pricing/[id]` | `WarehousePriceDetailPage` | Warehouse | Price history, margin analysis · **Planned / Naming mismatch** |
| `/warehouse/offers` | `WarehouseOffersPage` | Warehouse | Active offers: CRUD, schedule, archive · **Implemented** |
| `/warehouse/offers/new` | `WarehouseOfferFormPage` | Warehouse | Create offer: products, discount, dates, limits · **Implemented** |
| `/warehouse/offers/[id]/edit` | `WarehouseOfferFormPage` | Warehouse | Edit offer · **Implemented** |
| `/warehouse/offers/scheduled` | `WarehouseScheduledOffersPage` | Warehouse | Future-dated offers · **Planned / Naming mismatch** |
| `/warehouse/offers/expired` | `WarehouseExpiredOffersPage` | Warehouse | Archived offers · **Planned / Naming mismatch** |
| `/warehouse/orders` | `WarehouseOrdersPage` | Warehouse | Master order list: filterable by status, pharmacy, date · **Implemented** |
| `/warehouse/orders/incoming` | `WarehouseIncomingOrdersPage` | Warehouse | Pending review · **Planned / Naming mismatch** |
| `/warehouse/orders/accepted` | `WarehouseAcceptedOrdersPage` | Warehouse | Being prepared · **Planned / Naming mismatch** |
| `/warehouse/orders/ready` | `WarehouseReadyToShipPage` | Warehouse | Packed, awaiting courier · **Planned / Naming mismatch** |
| `/warehouse/orders/shipped` | `WarehouseShippedOrdersPage` | Warehouse | In transit · **Planned / Naming mismatch** |
| `/warehouse/orders/delivered` | `WarehouseDeliveredOrdersPage` | Warehouse | Completed · **Planned / Naming mismatch** |
| `/warehouse/orders/rejected` | `WarehouseRejectedOrdersPage` | Warehouse | With reasons · **Planned / Naming mismatch** |
| `/warehouse/orders/[id]` | `WarehouseOrderDetailPage` | Warehouse | Order detail: items, pricing, actions (accept/reject/prepare/ship) · **Implemented** |
| `/warehouse/shipments` | `WarehouseShipmentsPage` | Warehouse | Master shipment list · **Planned / Naming mismatch** |
| `/warehouse/shipments/new` | `WarehouseCreateShipmentPage` | Warehouse | Create from accepted order · **Planned / Naming mismatch** |
| `/warehouse/shipments/in-transit` | `WarehouseInTransitShipmentsPage` | Warehouse | Tracking · **Planned / Naming mismatch** |
| `/warehouse/shipments/delivered` | `WarehouseDeliveredShipmentsPage` | Warehouse | Confirmed · **Planned / Naming mismatch** |
| `/warehouse/shipments/exceptions` | `WarehouseShipmentExceptionsPage` | Warehouse | Delayed, lost, damaged · **Planned / Naming mismatch** |
| `/warehouse/shipments/[id]` | `WarehouseShipmentDetailPage` | Warehouse | Shipment detail: items, tracking, status actions · **Planned / Naming mismatch** |
| `/warehouse/returns` | `WarehouseReturnsPage` | Warehouse | Master returns list · **Planned / Naming mismatch** |
| `/warehouse/returns/pending` | `WarehousePendingReturnsPage` | Warehouse | Under review · **Planned / Naming mismatch** |
| `/warehouse/returns/approved` | `WarehouseApprovedReturnsPage` | Warehouse | Awaiting receipt · **Planned / Naming mismatch** |
| `/warehouse/returns/received` | `WarehouseReceivedReturnsPage` | Warehouse | Inspected · **Planned / Naming mismatch** |
| `/warehouse/returns/restocked` | `WarehouseRestockedReturnsPage` | Warehouse | Back in inventory · **Planned / Naming mismatch** |
| `/warehouse/returns/rejected` | `WarehouseRejectedReturnsPage` | Warehouse | With reasons · **Planned / Naming mismatch** |
| `/warehouse/returns/[id]` | `WarehouseReturnDetailPage` | Warehouse | Return detail: review, approve/reject, receive, inspect · **Planned / Naming mismatch** |
| `/warehouse/customers` | `WarehouseCustomersPage` | Warehouse | Pharmacy CRM: list, search, segments, communications · **Planned / Naming mismatch** |
| `/warehouse/customers/[id]` | `WarehouseCustomerDetailPage` | Warehouse | Pharmacy detail: orders, spend, credit, contact · **Planned / Naming mismatch** |
| `/warehouse/reports` | `WarehouseReportsPage` | Warehouse | Report dashboard: sales, inventory, profitability, expiry, returns · **Planned / Naming mismatch** |
| `/warehouse/reports/sales` | `WarehouseSalesReportPage` | Warehouse | Revenue, orders, AOV, trends · **Planned / Naming mismatch** |
| `/warehouse/reports/inventory` | `WarehouseInventoryReportPage` | Warehouse | Turnover, aging, valuation · **Planned / Naming mismatch** |
| `/warehouse/reports/profitability` | `WarehouseProfitabilityReportPage` | Warehouse | By medicine, pharmacy, category · **Planned / Naming mismatch** |
| `/warehouse/reports/expiry` | `WarehouseExpiryReportPage` | Warehouse | Upcoming expiries · **Planned / Naming mismatch** |
| `/warehouse/reports/returns` | `WarehouseReturnsReportPage` | Warehouse | Rate, reasons, cost · **Planned / Naming mismatch** |
| `/warehouse/reports/custom` | `WarehouseCustomReportPage` | Warehouse | Builder: date range, filters, export · **Planned / Naming mismatch** |
| `/warehouse/settings` | `WarehouseSettingsPage` | Warehouse | Profile, branches, users, notifications, integration · **Implemented** |
| `/warehouse/settings/profile` | `WarehouseProfileSettingsPage` | Warehouse | Name, logo, address, contact, license · **Planned / Naming mismatch** |
| `/warehouse/settings/branches` | `WarehouseBranchesSettingsPage` | Warehouse | Multi-location management · **Planned / Naming mismatch** |
| `/warehouse/settings/users` | `WarehouseUsersSettingsPage` | Warehouse | Staff accounts (demo) · **Planned / Naming mismatch** |
| `/warehouse/settings/notifications` | `WarehouseNotificationSettingsPage` | Warehouse | Email/SMS preferences · **Planned / Naming mismatch** |
| `/warehouse/settings/integration` | `WarehouseIntegrationSettingsPage` | Warehouse | API keys (placeholder) · **Planned / Naming mismatch** |

### 6. Super Admin Portal (`/admin/*`) — **NEW**

**Layout:** `app/admin/layout.jsx` — `AdminShell` with sidebar, header, global search, breadcrumbs

| Route | Component | Auth | Description |
|-------|-----------|------|-------------|
| `/admin` | `redirect → /admin/dashboard` | Admin | Entry point · **Implemented** |
| `/admin/dashboard` | `AdminDashboardPage` | Admin | Platform KPIs: users, pharmacies, warehouses, orders, revenue, growth charts · **Implemented** |
| `/admin/users` | `AdminUsersPage` | Admin | All users table: search, filter by role/status, actions · **Implemented** |
| `/admin/users/[id]` | `AdminUserDetailPage` | Admin | User detail: profile, activity, orders, impersonate · **Implemented** |
| `/admin/users/new` | `AdminUserFormPage` | Admin | Invite new user (admin only) · **Planned / Naming mismatch** |
| `/admin/pharmacies` | `AdminPharmaciesPage` | Admin | All pharmacies: search, filter, status, actions · **Implemented** |
| `/admin/pharmacies/pending` | `AdminPendingPharmaciesPage` | Admin | Approval queue with documents · **Planned / Naming mismatch** |
| `/admin/pharmacies/active` | `AdminActivePharmaciesPage` | Admin | Manage active: suspend, reactivate · **Planned / Naming mismatch** |
| `/admin/pharmacies/suspended` | `AdminSuspendedPharmaciesPage` | Admin | Reactivate suspended · **Planned / Naming mismatch** |
| `/admin/pharmacies/[id]` | `AdminPharmacyDetailPage` | Admin | Pharmacy detail: license, owner, orders, inventory, activity · **Implemented** |
| `/admin/warehouses` | `AdminWarehousesPage` | Admin | All warehouses: search, filter, status · **Implemented** |
| `/admin/warehouses/pending` | `AdminPendingWarehousesPage` | Admin | Approval queue · **Planned / Naming mismatch** |
| `/admin/warehouses/active` | `AdminActiveWarehousesPage` | Admin | Manage active · **Planned / Naming mismatch** |
| `/admin/warehouses/suspended` | `AdminSuspendedWarehousesPage` | Admin | Reactivate · **Planned / Naming mismatch** |
| `/admin/warehouses/[id]` | `AdminWarehouseDetailPage` | Admin | Warehouse detail: license, owner, pharmacies, orders, activity · **Implemented** |
| `/admin/approvals` | `AdminApprovalsPage` | Admin | Unified approval queue: pharmacies + warehouses · **Planned / Naming mismatch** |
| `/admin/approvals/history` | `AdminApprovalHistoryPage` | Admin | Approved/rejected log · **Planned / Naming mismatch** |
| `/admin/medicines` | `AdminMedicinesPage` | Admin | Global catalog: CRUD, search, filters, duplicates · **Implemented** |
| `/admin/medicines/new` | `AdminMedicineFormPage` | Admin | Add medicine · **Planned / Naming mismatch** |
| `/admin/medicines/[id]/edit` | `AdminMedicineFormPage` | Admin | Edit medicine · **Planned / Naming mismatch** |
| `/admin/medicines/categories` | `AdminCategoriesPage` | Admin | Category hierarchy · **Planned / Naming mismatch** |
| `/admin/medicines/ingredients` | `AdminIngredientsPage` | Admin | Active ingredients master · **Planned / Naming mismatch** |
| `/admin/medicines/manufacturers` | `AdminManufacturersPage` | Admin | Manufacturers master · **Planned / Naming mismatch** |
| `/admin/medicines/forms` | `AdminDosageFormsPage` | Admin | Dosage forms master · **Planned / Naming mismatch** |
| `/admin/medicines/strengths` | `AdminStrengthsPage` | Admin | Strengths master · **Planned / Naming mismatch** |
| `/admin/medicines/duplicates` | `AdminDuplicatesPage` | Admin | Detection + merge tool · **Planned / Naming mismatch** |
| `/admin/orders` | `AdminPlatformOrdersPage` | Admin | Cross-portal orders: filter by pharmacy, warehouse, status, date · **Implemented** |
| `/admin/orders/[id]` | `AdminOrderDetailPage` | Admin | Order detail with full context · **Planned / Naming mismatch** |
| `/admin/offers` | `AdminPlatformOffersPage` | Admin | All warehouse offers: active, expired, violations · **Planned / Naming mismatch** |
| `/admin/offers/active` | `AdminActiveOffersPage` | Admin | Currently running · **Planned / Naming mismatch** |
| `/admin/offers/expired` | `AdminExpiredOffersPage` | Admin | History · **Planned / Naming mismatch** |
| `/admin/offers/violations` | `AdminViolationOffersPage` | Admin | Flagged offers · **Planned / Naming mismatch** |
| `/admin/analytics` | `AdminAnalyticsPage` | Admin | Analytics dashboard · **Planned / Naming mismatch** |
| `/admin/analytics/users` | `AdminUserAnalyticsPage` | Admin | Growth, retention, roles · **Planned / Naming mismatch** |
| `/admin/analytics/pharmacies` | `AdminPharmacyAnalyticsPage` | Admin | Onboarding, activity, churn · **Planned / Naming mismatch** |
| `/admin/analytics/warehouses` | `AdminWarehouseAnalyticsPage` | Admin | Coverage, performance · **Planned / Naming mismatch** |
| `/admin/analytics/orders` | `AdminOrderAnalyticsPage` | Admin | Volume, value, completion · **Planned / Naming mismatch** |
| `/admin/analytics/medicines` | `AdminMedicineAnalyticsPage` | Admin | Top searched, sold, gaps · **Planned / Naming mismatch** |
| `/admin/analytics/revenue` | `AdminRevenueAnalyticsPage` | Admin | Platform fees (mock) · **Planned / Naming mismatch** |
| `/admin/analytics/custom` | `AdminCustomAnalyticsPage` | Admin | Builder · **Planned / Naming mismatch** |
| `/admin/activity-logs` | `AdminActivityLogsPage` | Admin | Paginated audit trail: user, action, entity, old/new, timestamp · **Planned / Naming mismatch** |
| `/admin/activity-logs/[id]` | `AdminActivityLogDetailPage` | Admin | Log detail · **Planned / Naming mismatch** |
| `/admin/settings` | `AdminSettingsPage` | Admin | Platform configuration · **Implemented** |
| `/admin/settings/platform` | `AdminPlatformSettingsPage` | Admin | Name, logo, contact, terms · **Planned / Naming mismatch** |
| `/admin/settings/roles` | `AdminRolesSettingsPage` | Admin | Permission matrix (view) · **Planned / Naming mismatch** |
| `/admin/settings/notifications` | `AdminNotificationSettingsPage` | Admin | Templates, channels · **Planned / Naming mismatch** |
| `/admin/settings/ui` | `AdminUISettingsPage` | Admin | Theme, language defaults · **Planned / Naming mismatch** |
| `/admin/settings/features` | `AdminFeatureFlagsPage` | Admin | Module toggles · **Planned / Naming mismatch** |
| `/admin/settings/demo` | `AdminDemoSettingsPage` | Admin | Reset all, seed options · **Planned / Naming mismatch** |

---


### المسارات الموجودة خارج السجل السابق

- `/account` — Implemented
- `/addresses` — Implemented
- `/addresses/edit` — Implemented
- `/admin/activity` — Implemented
- `/admin/categories` — Implemented
- `/admin/forgot-password` — Implemented
- `/admin/medicines/[id]` — Implemented
- `/admin/notifications` — Implemented
- `/auth/google/callback` — Implemented
- `/auth/google/error` — Implemented
- `/auth/google/link` — Implemented
- `/cart` — Implemented
- `/checkout` — Implemented
- `/favorites` — Implemented
- `/forgot-password` — Implemented
- `/login` — Implemented
- `/medicine/[id]` — Implemented
- `/notifications` — Implemented
- `/orders` — Implemented
- `/orders/[id]` — Implemented
- `/patient/cart` — Implemented
- `/patient/checkout` — Implemented
- `/patient/orders` — Implemented
- `/patient/orders/[id]` — Implemented
- `/patient/pharmacies` — Implemented
- `/patient/prescriptions` — Implemented
- `/patient/prescriptions/[id]` — Implemented
- `/pharmacist/forgot-password` — Implemented
- `/pharmacist/login` — Implemented
- `/pharmacist/medicines/[id]` — Implemented
- `/pharmacist/order-success/[id]` — Implemented
- `/pharmacist/purchase-cart/review` — Implemented
- `/pharmacist/register` — Implemented
- `/prescription/[id]` — Implemented
- `/reset-password` — Implemented
- `/role` — Implemented
- `/search` — Implemented
- `/signup` — Implemented
- `/warehouse/forgot-password` — Implemented
- `/warehouse/login` — Implemented
- `/warehouse/notifications` — Implemented
- `/warehouse/profile` — Implemented
- `/warehouse/register` — Implemented
- `/welcome` — Implemented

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