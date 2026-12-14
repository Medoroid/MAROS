# MARO Implementation Plan

**Version:** 1.0  
**Date:** 2026-12-10  
**Status:** Draft — Ready for Execution

---

## Overview

This plan transforms the current MARO project (Patient + Pharmacist portals) into a **complete 4-role platform** with Landing Page, Patient Portal, Pharmacist Portal, Warehouse Portal, and Super Admin Portal — all powered by a unified mock data layer with backend-ready service abstractions.

---

## Phase Structure

| Phase | Focus | Duration | Deliverable |
|-------|-------|----------|-------------|
| **A** | Audit & Architecture | 1 day | This audit, Route Map, Design System hardening |
| **B** | Landing Page & Auth | 2 days | `/`, role selection, unified auth, route guards |
| **C** | Patient Portal Completion | 3 days | All missing patient pages + enhanced search |
| **D** | Pharmacist Portal Completion | 3 days | Inventory CRUD, shipments, returns, reports |
| **E** | Warehouse Portal (New) | 5 days | Full portal: dashboard, catalog, inventory, orders, shipments, returns, customers, reports |
| **F** | Super Admin Portal (New) | 4 days | Full admin: users, pharmacies, warehouses, catalog, orders, offers, analytics, audit |
| **G** | Unified Mock Data & Business Logic | 3 days | Single data layer, service interfaces, state persistence, transitions |
| **H** | Backend Integration Prep | 2 days | API contracts, adapter pattern, integration guide |
| **I** | QA, Testing & Documentation | 2 days | E2E tests, build/lint, 10 documentation files |

**Total Estimated:** 25 working days

---

## Phase A: Audit & Architecture (Day 1) ✅ IN PROGRESS

### Tasks
- [x] Create PROJECT-AUDIT.md
- [x] Create IMPLEMENTATION-PLAN.md (this file)
- [x] Create ROUTE-MAP.md
- [ ] Harden Design System: ensure all tokens available as Tailwind utilities
- [ ] Create shared UI component library (Button, Card, Input, Select, Table, Modal, Toast, Badge, Avatar, Breadcrumb, Pagination, DataGrid, Chart)
- [ ] Define TypeScript interfaces for all domain entities
- [ ] Set up `src/data/mock/` directory structure

### Design System Hardening Checklist
- [ ] Color tokens → `bg-navy`, `text-teal`, `border-brand-blue`, etc.
- [ ] Spacing tokens → consistent `p-4`, `gap-6`, `space-y-8`
- [ ] Radius tokens → `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`
- [ ] Typography → `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`, `font-semibold`, `font-bold`
- [ ] Shadow → `shadow-card` utility
- [ ] Motion → `intro-rise`, `intro-draw`, `auth-form-enter`
- [ ] Component utilities → `surface`, `tabular`, `btn-primary`, `btn-teal`, `btn-outline`, `btn-ghost`

### Shared Component Library (New: `components/ui/`)
| Component | Priority | Notes |
|-----------|----------|-------|
| `Button` | High | Variants: primary, teal, outline, ghost, destructive; sizes: sm, md, lg |
| `Input` | High | Label, error, hint, icon support |
| `Select` | High | Searchable, multi-select option |
| `Card` | High | `surface` utility wrapper |
| `Table` / `DataGrid` | High | Sortable, filterable, pagination, row selection |
| `Modal` / `Dialog` | High | Accessible, focus trap, portal |
| `Toast` | High | Sonner wrapper with consistent API |
| `Badge` | High | Variants: stock (in/low/out), status, rx, category |
| `Avatar` | Medium | Image + fallback initials |
| `Breadcrumb` | Medium | RTL-aware |
| `Pagination` | Medium | Page size selector |
| `Chart` | Medium | Wrapper for recharts/chart.js (bar, line, pie, area) |
| `Tabs` | Medium | Keyboard navigation |
| `Tooltip` | Low | Hover/focus |
| `DropdownMenu` | Medium | Actions, navigation |
| `Sidebar` | High | Collapsible, mobile drawer |
| `Header` | High | User menu, notifications, search |
| `EmptyState` | High | Illustration + action |
| `LoadingSkeleton` | High | Match component shapes |

---

## Phase B: Landing Page & Auth (Days 2-3)

### B.1 Landing Page (`/`)
**Route:** `/` (replaces current patient home)

**Sections:**
1. **Navbar** — MARO logo, language toggle (AR/EN), "Login" dropdown with role links
2. **Hero** — Headline, sub-headline, CTA buttons ("Start as Patient", "Start as Pharmacist", "Start as Warehouse"), trust indicators
3. **What is MARO?** — 3-column value props: Patients find meds, Pharmacies optimize supply, Warehouses reach buyers
4. **How It Works** — 4-step visual flow: Search → Compare → Order → Track
5. **Platform Benefits** — 6 cards: Real-time prices, Verified pharmacies, Warehouse direct, Smart alerts, Arabic-first, Secure demo
6. **Role Selection** — 3 large cards (Patient, Pharmacist, Warehouse) with icon, description, 4 key features each, "Enter Portal" button
7. **Steps to Use** — Numbered steps per role
8. **FAQ** — Accordion: 8-10 questions
9. **Footer** — Links, contact, social, legal, "Super Admin Access" (small link to `/admin/login`)

**Technical:**
- New layout: `app/(landing)/layout.jsx` + `app/(landing)/page.jsx`
- Client component for interactive FAQ, language toggle
- Responsive: mobile-first, breakpoint at 768px
- RTL/LTR toggle updates `dir` and `lang` on `<html>`

### B.2 Unified Auth System
**Routes:**
- `/auth/patient/login` | `/auth/patient/register`
- `/auth/pharmacist/login` | `/auth/pharmacist/register`
- `/auth/warehouse/login` | `/auth/warehouse/register`
- `/admin/login` (Super Admin only)

**Architecture:**
```
app/
  (auth)/
    layout.jsx          # AuthLayout: centered card, demo badge, logo
    patient/
      login/page.jsx
      register/page.jsx
    pharmacist/
      login/page.jsx
      register/page.jsx
    warehouse/
      login/page.jsx
      register/page.jsx
  admin/
    login/page.jsx
```

**Auth Context (`lib/auth/`):**
- `AuthProvider` — wraps entire app, manages current user, role, permissions
- `useAuth()` — hook for components
- `useRoleGuard(allowedRoles)` — redirects if unauthorized
- Demo credentials stored in mock data
- Session persisted in localStorage (`maros-auth-v1`)
- **No real JWT** — client-side demo only

**Demo Accounts (Documented in DEMO-ACCOUNTS.md):**
| Role | Email | Password |
|------|-------|----------|
| Patient | `patient@demo.maro` | `demo1234` |
| Pharmacist | `pharmacist@demo.maro` | `demo1234` |
| Warehouse | `warehouse@demo.maro` | `demo1234` |
| Super Admin | `admin@demo.maro` | `demo1234` |

### B.3 Route Protection
- **Public:** `/`, `/auth/**`, `/admin/login`
- **Patient:** `/patient/**` → requires `role === 'patient'`
- **Pharmacist:** `/pharmacist/**` → requires `role === 'pharmacist'`
- **Warehouse:** `/warehouse/**` → requires `role === 'warehouse'`
- **Admin:** `/admin/**` → requires `role === 'admin'`

**Implementation:** Middleware (`middleware.js`) + client-side guards in layouts.

---

## Phase C: Patient Portal Completion (Days 4-6)

### Current State → Target State
| Page | Current | Target |
|------|---------|--------|
| Dashboard | HomeScreen | Personalized: welcome, search bar, recent searches, saved meds, nearby pharmacies, notifications, quick actions |
| Medicine Search | SearchScreen | Advanced filters: name, active ingredient, strength, manufacturer, category, price range, availability, dosage form, sort |
| Medicine Details | MedicineScreen | Full details: images, description, category, availability, price comparison table |
| Available Pharmacies | MedicineScreen offers | Dedicated page: list with distance, price, stock, hours, contact, map |
| Pharmacy Details | N/A | New page: profile, medicines, prices, hours, map |
| Profile | AccountScreen | Edit profile, addresses, preferences |
| Saved Medicines | FavoritesScreen | Enhanced: categories, notes, price alerts |
| Search History | N/A | New page: paginated, filterable, "search again" |
| Notifications | NotificationsScreen | Enhanced: categories, actions, mark all read |
| Settings | N/A | New page: language, notifications, privacy, demo reset |
| Help & Support | N/A | New page: FAQ, contact form, chat placeholder |

### New Routes
```
app/
  (patient)/
    layout.jsx              # PatientShell: header, bottom nav, sidebar (desktop)
    dashboard/page.jsx
    medicines/
      page.jsx              # Search + filters
      [id]/page.jsx         # Details
      [id]/pharmacies/page.jsx  # Pharmacies with this medicine
    pharmacies/
      [id]/page.jsx         # Pharmacy details
    saved-medicines/page.jsx
    search-history/page.jsx
    notifications/page.jsx
    profile/page.jsx
    settings/page.jsx
    help/page.jsx
```

### Key Enhancements
1. **Search Service** — `patientService.searchMedicines(filters)` with debounced input
2. **Comparison Table** — Sortable columns: Pharmacy, Price, Stock, Distance, ETA
3. **Price Alert** — Save medicine → notify when price drops (mock)
4. **Recent Searches** — Persisted, clickable chips
5. **Empty States** — Illustrations + helpful actions for all lists

---

## Phase D: Pharmacist Portal Completion (Days 7-9)

### Missing Pages
| Page | Route | Description |
|------|-------|-------------|
| **Inventory Management** | `/pharmacist/inventory` | CRUD: add/edit/delete medicines in pharmacy stock; batch tracking; expiry alerts; min stock alerts |
| **Suppliers** | `/pharmacist/suppliers` | Warehouse list with relationship status, order history, total spend, favorite toggle |
| **Offers** | `/pharmacist/offers` | Active/expired warehouse offers; filter by medicine, discount, date |
| **Shipments** | `/pharmacist/shipments` | Incoming shipments tracking: shipment #, warehouse, order, status, ETA, receive action |
| **Returns** | `/pharmacist/returns` | Create return (select order, items, qty, reason); track status; history |
| **Reports** | `/pharmacist/reports` | Inventory value, low stock, expiry, purchase trends, supplier performance; charts + CSV export |
| **Branch Info** | `/pharmacist/branches` | Multi-branch demo: list, switch context |
| **Employees** | `/pharmacist/employees` | Staff list (demo): roles, permissions |

### Enhanced Existing Pages
- **Dashboard** — Add charts (recharts): monthly purchases, top medicines, stock health
- **Medicines** — Add "Add to Inventory" action; inline edit price/stock
- **Compare** — Save comparison as PDF (mock)
- **Orders** — Add filters: date range, warehouse, status, amount
- **Profile** — Add license info, working hours, delivery zones

### Business Logic (Mock)
- **Inventory CRUD** → updates localStorage, triggers notifications
- **Low Stock Alert** → auto-notification when qty < minStock
- **Expiry Alert** → 30/15/7 day warnings
- **Order → Shipment** → status transition creates shipment record
- **Receive Shipment** → adds qty to inventory, creates notification
- **Return Approval** → warehouse approves → qty restored to pharmacy inventory

---

## Phase E: Warehouse Portal (Days 10-14) — NEW

### Layout: `app/warehouse/layout.jsx`
- **Sidebar** (desktop fixed right, RTL): Navigation groups
- **Header**: Warehouse name, notifications, user menu, quick actions
- **Breadcrumbs**: Auto-generated from route
- **Mobile**: Drawer + bottom nav

### Navigation Structure
```
Dashboard
├── Overview

Medicines
├── Catalog          # Master medicine list (CRUD)
├── Categories       # Manage categories

Inventory
├── Stock Levels     # Current qty, reserved, available, incoming
├── Batches          # Batch tracking: mfg date, exp date, qty
├── Movements        # Audit log: in/out/adjustment/transfer
├── Alerts           # Low stock, expiring, dead stock

Pricing
├── Price List       # Cost, sell price, margin, history
├── Bulk Pricing     # Tiered pricing for pharmacies
├── Price History    # Audit trail

Offers
├── Active Offers    # CRUD: create/edit/deactivate
├── Scheduled Offers # Future-dated
├── Expired Offers   # Archive

Orders
├── Incoming         # Pending review
├── Accepted         # Being prepared
├── Ready to Ship    # Packed, awaiting courier
├── Shipped          # In transit
├── Delivered        # Completed
├── Rejected         # With reasons
└── All Orders       # Filterable master list

Shipments
├── Create Shipment  # From accepted order
├── In Transit       # Tracking
├── Delivered        # Confirmed
└── Exceptions       # Delayed, lost, damaged

Returns
├── Pending Review   # From pharmacies
├── Approved         # Awaiting receipt
├── Received         # Inspected
├── Restocked        # Back in inventory
└── Rejected         # With reasons

Customers
├── Pharmacies       # CRM: list, details, order history, credit limit
├── Segments         # Tier: Gold/Silver/Bronze
└── Communications   # Announcements, offer notifications

Reports
├── Sales            # Revenue, orders, AOV
├── Inventory        # Turnover, aging, valuation
├── Profitability    # By medicine, pharmacy, category
├── Expiry           # Upcoming expiries
├── Returns          # Rate, reasons, cost
└── Custom           # Date range, filters, export

Settings
├── Profile          # Name, logo, address, contact
├── Branches         # Multi-location
├── Users            # Staff accounts (demo)
├── Notifications    # Email/SMS preferences
└── Integration      # API keys (placeholder)
```

### Key Business Logic (Mock)
- **Order Acceptance** → reserves stock (available -= qty)
- **Order Rejection** → no stock change, notification to pharmacy
- **Preparation** → moves qty from available → reserved
- **Shipment Creation** → moves qty from reserved → shipped
- **Delivery Confirmation** → moves qty from shipped → deducted from total
- **Return Receipt** → inspection → if pass: available += qty; if fail: damaged += qty
- **Price Change** → history log, affects new orders only
- **Offer Activation** → applies discount to eligible orders during date range

---

## Phase F: Super Admin Portal (Days 15-18) — NEW

### Layout: `app/admin/layout.jsx`
- **Sidebar**: Navigation groups
- **Header**: Platform name, global search, notifications, admin profile
- **Breadcrumbs**

### Navigation Structure
```
Dashboard
├── Overview           # KPIs: users, pharmacies, warehouses, orders, revenue, growth charts

User Management
├── All Users          # Table: name, email, role, status, last login, actions
├── Patients           # Filtered view
├── Pharmacists        # Filtered view
├── Warehouses         # Filtered view
├── Admins             # Filtered view
└── Invite User        # Modal form

Pharmacy Management
├── All Pharmacies     # Table: name, owner, license, status, city, orders, actions
├── Pending Approval   # License review, approve/reject
├── Active             # Manage: suspend, reactivate
├── Suspended          # Reactivate
└── Documents          # License, ID (mock)

Warehouse Management
├── All Warehouses     # Table: name, owner, license, status, city, pharmacies, orders
├── Pending Approval   # Review, approve/reject
├── Active             # Manage
├── Suspended          # Reactivate
└── Documents          # License, certifications

Approvals
├── Pharmacy Requests  # Queue with docs
├── Warehouse Requests # Queue with docs
└── History            # Approved/rejected log

Medicine Catalog
├── All Medicines      # Master list: search, filter, CRUD
├── Categories         # Manage hierarchy
├── Active Ingredients # Master list
├── Manufacturers      # Master list
├── Dosage Forms       # Master list
├── Strengths          # Master list
└── Duplicates         # Detection + merge tool

Platform Orders
├── All Orders         # Cross-portal: filter by pharmacy, warehouse, status, date
├── By Pharmacy        # Drill-down
├── By Warehouse       # Drill-down
├── Disputes           # Flagged orders
└── Export             # CSV/Excel

Platform Offers
├── All Offers         # From all warehouses
├── Active             # Currently running
├── Expired            # History
├── Violations         # Flagged (mock)
└── Moderate           # Deactivate action

Analytics
├── Users              # Growth, retention, roles
├── Pharmacies         # Onboarding, activity, churn
├── Warehouses         # Onboarding, coverage, performance
├── Orders             # Volume, value, completion rate
├── Medicines          # Top searched, top sold, gaps
├── Revenue            # Platform fees (mock)
└── Custom Reports     # Builder

Activity Logs
├── All Events         # Paginated: user, action, entity, old/new values, timestamp
├── By User            # Filter
├── By Entity          # Filter
├── By Action          # Filter
└── Export             # CSV

Settings
├── Platform Info      # Name, logo, contact, terms
├── Roles & Permissions # Matrix (view only)
├── Notifications      # Templates, channels
├── UI Configuration   # Theme, language defaults
├── Feature Flags      # Toggle modules
└── Demo Data          # Reset all, seed options
```

### Key Features
- **Impersonation** — "View as Pharmacy/Warehouse" (mock)
- **Bulk Actions** — Approve multiple, suspend multiple
- **Audit Trail** — Every admin action logged
- **Role Matrix** — Visual permission grid (read-only)

---

## Phase G: Unified Mock Data & Business Logic (Days 19-21)

### Directory Structure
```
src/
  data/
    mock/
      users.js              # All users across roles
      patients.js           # Patient profiles
      pharmacies.js         # Pharmacy profiles + inventory
      warehouses.js         # Warehouse profiles
      medicines.js          # Global medicine catalog (master)
      inventory.js          # Pharmacy + warehouse stock
      batches.js            # Batch tracking
      orders.js             # Patient orders + purchase orders
      order-items.js        # Line items
      shipments.js          # Shipment records
      returns.js            # Return requests
      offers.js             # Pharmacy + warehouse offers
      notifications.js      # All notifications
      activity-logs.js      # Audit trail
      categories.js         # Medicine categories
      manufacturers.js      # Manufacturers
      dosage-forms.js       # Forms
      strengths.js          # Strengths
    seeds/
      demo-data.js          # Deterministic seed generators
      reset.js              # Reset all localStorage keys
  services/
    interfaces/
      auth.service.ts
      patient.service.ts
      pharmacy.service.ts
      warehouse.service.ts
      admin.service.ts
      medicine.service.ts
      order.service.ts
      inventory.service.ts
      shipment.service.ts
      return.service.ts
    mock/
      auth.service.mock.ts
      patient.service.mock.ts
      pharmacy.service.mock.ts
      warehouse.service.mock.ts
      admin.service.mock.ts
      medicine.service.mock.ts
      order.service.mock.ts
      inventory.service.mock.ts
      shipment.service.mock.ts
      return.service.mock.ts
    adapters/
      mock.adapter.ts       # Implements all interfaces
      http.adapter.ts       # Stub for real API
  config/
    data-mode.ts            # 'mock' | 'api'
  types/
    index.ts                # All shared TypeScript interfaces
```

### Service Interfaces (Key Methods)

```typescript
// auth.service.ts
interface AuthService {
  login(role: Role, email: string, password: string): Promise<UserSession>
  logout(): Promise<void>
  getCurrentUser(): Promise<UserSession | null>
  register(role: Role, data: RegisterData): Promise<UserSession>
  resetPassword(email: string): Promise<void>
}

// patient.service.ts
interface PatientService {
  searchMedicines(filters: MedicineFilters): Promise<Paginated<MedicineSearchResult>>
  getMedicineDetails(id: string): Promise<MedicineDetails | null>
  getAvailablePharmacies(medicineId: string): Promise<PharmacyOffer[]>
  getPharmacyDetails(id: string): Promise<PharmacyDetails | null>
  getSavedMedicines(): Promise<SavedMedicine[]>
  saveMedicine(medicineId: string): Promise<void>
  unsaveMedicine(medicineId: string): Promise<void>
  getSearchHistory(): Promise<SearchHistoryItem[]>
  addSearchHistory(query: string): Promise<void>
  getNotifications(): Promise<Notification[]>
  markNotificationRead(id: string): Promise<void>
  getProfile(): Promise<PatientProfile>
  updateProfile(data: Partial<PatientProfile>): Promise<PatientProfile>
}

// pharmacy.service.ts
interface PharmacyService {
  getDashboard(): Promise<PharmacyDashboard>
  getInventory(filters: InventoryFilters): Promise<Paginated<InventoryItem>>
  createInventoryItem(data: CreateInventoryItem): Promise<InventoryItem>
  updateInventoryItem(id: string, data: UpdateInventoryItem): Promise<InventoryItem>
  deleteInventoryItem(id: string): Promise<void>
  adjustStock(id: string, delta: number, reason: string): Promise<InventoryItem>
  searchWarehouseMedicines(filters: MedicineFilters): Promise<Paginated<WarehouseMedicineResult>>
  compareWarehouses(medicineId: string): Promise<WarehouseComparison>
  getCart(): Promise<PurchaseCart>
  addToCart(offerId: string, qty: number): Promise<PurchaseCart>
  updateCartItem(offerId: string, qty: number): Promise<PurchaseCart>
  removeCartItem(offerId: string): Promise<PurchaseCart>
  createPurchaseOrder(data: CreatePurchaseOrder): Promise<PurchaseOrder>
  getPurchaseOrders(filters: OrderFilters): Promise<Paginated<PurchaseOrder>>
  getPurchaseOrder(id: string): Promise<PurchaseOrderDetails>
  getShipments(filters: ShipmentFilters): Promise<Paginated<Shipment>>
  confirmShipmentReceipt(id: string): Promise<Shipment>
  createReturn(data: CreateReturn): Promise<ReturnRequest>
  getReturns(filters: ReturnFilters): Promise<Paginated<ReturnRequest>>
  getSuppliers(): Promise<Supplier[]>
  getOffers(filters: OfferFilters): Promise<Paginated<Offer>>
  getReports(type: ReportType, params: ReportParams): Promise<ReportData>
  getProfile(): Promise<PharmacyProfile>
  updateProfile(data: Partial<PharmacyProfile>): Promise<PharmacyProfile>
}

// warehouse.service.ts
interface WarehouseService {
  getDashboard(): Promise<WarehouseDashboard>
  getCatalog(filters: CatalogFilters): Promise<Paginated<CatalogItem>>
  createCatalogItem(data: CreateCatalogItem): Promise<CatalogItem>
  updateCatalogItem(id: string, data: UpdateCatalogItem): Promise<CatalogItem>
  deleteCatalogItem(id: string): Promise<void>
  getInventory(filters: InventoryFilters): Promise<Paginated<WarehouseInventoryItem>>
  adjustInventory(id: string, data: InventoryAdjustment): Promise<WarehouseInventoryItem>
  recordStockMovement(data: StockMovement): Promise<StockMovement>
  getPricing(filters: PricingFilters): Promise<Paginated<PriceRecord>>
  updatePricing(id: string, data: PriceUpdate): Promise<PriceRecord>
  getPriceHistory(medicineId: string): Promise<PriceHistoryEntry[]>
  getOffers(filters: OfferFilters): Promise<Paginated<WarehouseOffer>>
  createOffer(data: CreateOffer): Promise<WarehouseOffer>
  updateOffer(id: string, data: UpdateOffer): Promise<WarehouseOffer>
  deactivateOffer(id: string): Promise<void>
  getIncomingOrders(filters: OrderFilters): Promise<Paginated<WarehouseOrder>>
  getOrderDetails(id: string): Promise<WarehouseOrderDetails>
  updateOrderStatus(id: string, status: OrderStatus, note?: string): Promise<WarehouseOrder>
  prepareOrder(id: string): Promise<WarehouseOrder>
  createShipment(data: CreateShipment): Promise<Shipment>
  getShipments(filters: ShipmentFilters): Promise<Paginated<Shipment>>
  updateShipmentStatus(id: string, status: ShipmentStatus): Promise<Shipment>
  getReturns(filters: ReturnFilters): Promise<Paginated<ReturnRequest>>
  reviewReturn(id: string, decision: 'approve' | 'reject', note?: string): Promise<ReturnRequest>
  receiveReturn(id: string, inspectionResult: InspectionResult): Promise<ReturnRequest>
  getCustomers(filters: CustomerFilters): Promise<Paginated<PharmacyCustomer>>
  getCustomerDetails(id: string): Promise<PharmacyCustomerDetails>
  getReports(type: ReportType, params: ReportParams): Promise<ReportData>
  getProfile(): Promise<WarehouseProfile>
  updateProfile(data: Partial<WarehouseProfile>): Promise<WarehouseProfile>
}

// admin.service.ts
interface AdminService {
  getDashboard(): Promise<AdminDashboard>
  getUsers(filters: UserFilters): Promise<Paginated<User>>
  getUser(id: string): Promise<UserDetails>
  updateUser(id: string, data: UpdateUser): Promise<User>
  suspendUser(id: string): Promise<void>
  activateUser(id: string): Promise<void>
  getPharmacies(filters: PharmacyFilters): Promise<Paginated<PharmacySummary>>
  approvePharmacy(id: string): Promise<void>
  rejectPharmacy(id: string, reason: string): Promise<void>
  suspendPharmacy(id: string): Promise<void>
  getWarehouses(filters: WarehouseFilters): Promise<Paginated<WarehouseSummary>>
  approveWarehouse(id: string): Promise<void>
  rejectWarehouse(id: string, reason: string): Promise<void>
  suspendWarehouse(id: string): Promise<void>
  getMedicines(filters: MedicineFilters): Promise<Paginated<Medicine>>
  createMedicine(data: CreateMedicine): Promise<Medicine>
  updateMedicine(id: string, data: UpdateMedicine): Promise<Medicine>
  deleteMedicine(id: string): Promise<void>
  findDuplicateMedicines(): Promise<DuplicateGroup[]>
  mergeMedicines(primaryId: string, duplicateIds: string[]): Promise<void>
  getPlatformOrders(filters: OrderFilters): Promise<Paginated<PlatformOrder>>
  getPlatformOffers(filters: OfferFilters): Promise<Paginated<PlatformOffer>>
  deactivateOffer(id: string): Promise<void>
  getAnalytics(type: AnalyticsType, params: AnalyticsParams): Promise<AnalyticsData>
  getActivityLogs(filters: LogFilters): Promise<Paginated<ActivityLog>>
  getSettings(): Promise<PlatformSettings>
  updateSettings(data: Partial<PlatformSettings>): Promise<PlatformSettings>
}
```

### Data Mode Configuration
```typescript
// config/data-mode.ts
export type DataMode = 'mock' | 'api'

export const DATA_MODE: DataMode = (process.env.NEXT_PUBLIC_DATA_MODE as DataMode) || 'mock'

export function getService<T>(mockImpl: T, apiImpl: T): T {
  return DATA_MODE === 'api' ? apiImpl : mockImpl
}
```

### Business Logic Rules (Enforced in Mock Services)

#### Order Status Transitions
```
Patient Order:     awaiting_rx → received → preparing → out → delivered
                   ↑                ↑
                   └──── cancel ────┘

Purchase Order:    draft → submitted → accepted → preparing → ready_to_ship → shipped → delivered
                                    ↓              ↓
                                 rejected      cancelled

Shipment:          preparing → ready → shipped → delivered
                                    ↓
                                 delayed / cancelled

Return:            requested → under_review → approved → received → inspected → restocked
                                      ↓              ↓
                                   rejected      damaged
```

#### Stock Reservation Rules
- **Accept Purchase Order** → `available_qty -= ordered_qty` (reserved)
- **Prepare Order** → `reserved_qty -= prepared_qty`, `staging_qty += prepared_qty`
- **Create Shipment** → `staging_qty -= shipped_qty`, `shipped_qty += shipped_qty`
- **Confirm Delivery** → `shipped_qty -= delivered_qty`, `total_stock -= delivered_qty`
- **Return Approved** → `return_qty` held in quarantine
- **Return Inspected (Pass)** → `available_qty += passed_qty`
- **Return Inspected (Fail)** → `damaged_qty += failed_qty`

#### Price Calculation
```
effectivePrice = basePrice * (1 - discountPercentage/100) - discountFlat
lineTotal = effectivePrice * quantity
orderSubtotal = Σ lineTotal
orderDiscountTotal = Σ (basePrice * quantity * discountPercentage/100) + Σ (discountFlat * quantity)
orderTotal = orderSubtotal - orderDiscountTotal
```

#### Notification Triggers
| Event | Recipients | Type |
|-------|------------|------|
| Patient order placed | Pharmacy | `patient_order_new` |
| Pharmacy accepts order | Patient | `order_accepted` |
| Pharmacy rejects order | Patient | `order_rejected` |
| Order shipped | Patient | `order_shipped` |
| Order delivered | Patient | `order_delivered` |
| Purchase order submitted | Warehouse | `purchase_order_new` |
| Warehouse accepts PO | Pharmacy | `po_accepted` |
| Warehouse rejects PO | Pharmacy | `po_rejected` |
| Shipment created | Pharmacy | `shipment_created` |
| Shipment delivered | Pharmacy | `shipment_delivered` |
| Return requested | Warehouse | `return_requested` |
| Return approved | Pharmacy | `return_approved` |
| Return received | Warehouse | `return_received` |
| Low stock alert | Pharmacy/Warehouse | `low_stock` |
| Expiry alert | Pharmacy/Warehouse | `expiry_warning` |
| Price changed | Interested parties | `price_update` |
| Offer activated | Relevant pharmacies | `offer_active` |

---

## Phase H: Backend Integration Prep (Days 22-23)

### API-CONTRACT-DRAFT.md Structure
```markdown
# API Contract Draft — MARO Platform

## Base URL
`/api/v1`

## Authentication
- Bearer token (JWT) in Authorization header
- Refresh token rotation
- Role claims: `patient`, `pharmacist`, `warehouse`, `admin`

## Pagination
- Query: `?page=1&limit=20&sort=createdAt&order=desc`
- Response: `{ data: [], meta: { page, limit, total, totalPages } }`

## Filtering
- Standard: `?filter[field]=value`
- Range: `?filter[price][gte]=100&filter[price][lte]=500`
- Date: `?filter[createdAt][gte]=2026-01-01`

## Error Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "وصف الخطأ بالعربية",
    "details": [{ "field": "email", "message": "بريد إلكتروني غير صحيح" }]
  }
}
```

## Endpoints by Domain
### Auth
- `POST /auth/login` — `{ email, password, role }` → `{ user, accessToken, refreshToken }`
- `POST /auth/register` — `{ role, ...profile }` → `{ user, accessToken, refreshToken }`
- `POST /auth/refresh` — `{ refreshToken }` → `{ accessToken, refreshToken }`
- `POST /auth/logout` — invalidate refresh token
- `POST /auth/forgot-password` — `{ email }`
- `POST /auth/reset-password` — `{ token, password }`

### Patient
- `GET /medicines` — search with filters
- `GET /medicines/:id` — details
- `GET /medicines/:id/pharmacies` — offers
- `GET /pharmacies/:id` — details
- `GET /patient/saved-medicines`
- `POST /patient/saved-medicines` — `{ medicineId }`
- `DELETE /patient/saved-medicines/:id`
- `GET /patient/search-history`
- `GET /patient/notifications`
- `PATCH /patient/notifications/:id/read`
- `GET /patient/profile`
- `PATCH /patient/profile`

### Pharmacist
- `GET /pharmacist/dashboard`
- `GET /pharmacist/inventory` — CRUD
- `POST /pharmacist/inventory`
- `PATCH /pharmacist/inventory/:id`
- `DELETE /pharmacist/inventory/:id`
- `POST /pharmacist/inventory/:id/adjust`
- `GET /pharmacist/marketplace` — search warehouses
- `GET /pharmacist/marketplace/:medicineId/compare`
- `GET /pharmacist/cart`
- `POST /pharmacist/cart` — `{ offerId, quantity }`
- `PATCH /pharmacist/cart/:offerId` — `{ quantity }`
- `DELETE /pharmacist/cart/:offerId`
- `POST /pharmacist/orders` — create PO
- `GET /pharmacist/orders`
- `GET /pharmacist/orders/:id`
- `GET /pharmacist/shipments`
- `POST /pharmacist/shipments/:id/receive`
- `POST /pharmacist/returns`
- `GET /pharmacist/returns`
- `GET /pharmacist/suppliers`
- `GET /pharmacist/offers`
- `GET /pharmacist/reports/:type`

### Warehouse
- `GET /warehouse/dashboard`
- `GET /warehouse/catalog` — CRUD
- `POST /warehouse/catalog`
- `PATCH /warehouse/catalog/:id`
- `DELETE /warehouse/catalog/:id`
- `GET /warehouse/inventory`
- `POST /warehouse/inventory/adjust`
- `GET /warehouse/inventory/movements`
- `GET /warehouse/pricing`
- `PATCH /warehouse/pricing/:id`
- `GET /warehouse/offers` — CRUD
- `POST /warehouse/offers`
- `PATCH /warehouse/offers/:id`
- `POST /warehouse/offers/:id/deactivate`
- `GET /warehouse/orders`
- `GET /warehouse/orders/:id`
- `PATCH /warehouse/orders/:id/status`
- `POST /warehouse/orders/:id/prepare`
- `POST /warehouse/shipments`
- `GET /warehouse/shipments`
- `PATCH /warehouse/shipments/:id/status`
- `GET /warehouse/returns`
- `PATCH /warehouse/returns/:id/review`
- `POST /warehouse/returns/:id/receive`
- `GET /warehouse/customers`
- `GET /warehouse/reports/:type`

### Admin
- `GET /admin/dashboard`
- `GET /admin/users` — CRUD
- `PATCH /admin/users/:id`
- `POST /admin/users/:id/suspend`
- `POST /admin/users/:id/activate`
- `GET /admin/pharmacies`
- `POST /admin/pharmacies/:id/approve`
- `POST /admin/pharmacies/:id/reject`
- `POST /admin/pharmacies/:id/suspend`
- `GET /admin/warehouses`
- `POST /admin/warehouses/:id/approve`
- `POST /admin/warehouses/:id/reject`
- `POST /admin/warehouses/:id/suspend`
- `GET /admin/medicines` — CRUD
- `POST /admin/medicines`
- `PATCH /admin/medicines/:id`
- `DELETE /admin/medicines/:id`
- `GET /admin/medicines/duplicates`
- `POST /admin/medicines/merge`
- `GET /admin/orders`
- `GET /admin/offers`
- `POST /admin/offers/:id/deactivate`
- `GET /admin/analytics/:type`
- `GET /admin/activity-logs`
- `GET /admin/settings`
- `PATCH /admin/settings`

## Entity Relationships
```
User (1) ──< Pharmacy (1) ──< PharmacyInventory >── Medicine (1) >── Offer (n) >── Warehouse (1)
User (1) ──< Warehouse (1) ──< WarehouseInventory >── Medicine
User (1) ──< Patient (1) ──< PatientOrder >── Pharmacy
Pharmacy (1) ──< PurchaseOrder >── Warehouse (1)
PurchaseOrder (1) ──< Shipment (1)
PurchaseOrder (1) ──< Return (1)
Warehouse (1) ──< WarehouseOffer >── Medicine
```

## Permissions Matrix
| Endpoint | Patient | Pharmacist | Warehouse | Admin |
|----------|---------|------------|-----------|-------|
| /medicines | R | R | R | RW |
| /pharmacies | R | RW (own) | R | RW |
| /warehouses | - | R | RW (own) | RW |
| /orders (patient) | RW (own) | R (own pharmacy) | - | R |
| /orders (purchase) | - | RW (own) | R (own warehouse) | R |
| /inventory | - | RW (own) | RW (own) | R |
| /users | - | - | - | RW |
| /admin/* | - | - | - | RW |
```

### BACKEND-INTEGRATION-GUIDE.md Structure
1. **Overview** — How to switch from mock to API
2. **Environment Variables** — `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_DATA_MODE`
3. **Adapter Pattern** — `HttpAdapter` implements all service interfaces
4. **Authentication** — JWT interceptor, token refresh, role-based routing
5. **Error Handling** — Global error boundary, toast mapping
6. **Request/Response Transformers** — CamelCase ↔ snake_case, date serialization
7. **Pagination Helpers** — `usePaginatedQuery` hook
8. **Optimistic Updates** — React Query / SWR patterns
9. **Testing** — MSW handlers for mock API
10. **Deployment** — Build, env vars, health checks

---

## Phase I: QA, Testing & Documentation (Days 24-25)

### Testing Strategy
| Type | Tool | Coverage Target |
|------|------|-----------------|
| Unit | Vitest | Services, utilities, hooks (80%) |
| Integration | Playwright | Critical user flows (100%) |
| Visual | Playwright + pixelmatch | Key pages (landing, dashboards) |
| Accessibility | axe-core | WCAG 2.1 AA |
| Performance | Lighthouse CI | >90 on all metrics |

### Critical E2E Flows (Playwright)
1. **Landing → Role Select → Patient Login → Search → Save → View Saved**
2. **Landing → Role Select → Pharmacist Login → Dashboard → Search → Compare → Cart → Order → Track**
3. **Landing → Role Select → Warehouse Login → Dashboard → Order Review → Accept → Prepare → Ship → Deliver**
4. **Landing → Admin Login → Dashboard → Approve Pharmacy → View Analytics**
5. **Cross-role: Pharmacist creates PO → Warehouse accepts → Pharmacist receives → Inventory updates**
6. **Return flow: Pharmacist requests → Warehouse approves → Pharmacist ships → Warehouse receives → Restocks**
7. **RTL/EN toggle persists across navigation**
8. **Mobile responsive: all portals at 375px, 768px, 1440px**
9. **Demo reset: all portals restore seed data**
10. **Auth guards: unauthorized redirects to login with return URL**

### Build & Lint Gates
```bash
npm run lint      # Zero errors
npm run build     # Successful production build
npm run test:e2e  # All Playwright tests pass
```

### Documentation Deliverables
| File | Description |
|------|-------------|
| `PROJECT-AUDIT.md` | This audit (✅ Done) |
| `IMPLEMENTATION-PLAN.md` | This plan (✅ Done) |
| `ROUTE-MAP.md` | Complete route registry (✅ Next) |
| `FRONTEND-ARCHITECTURE.md` | Component hierarchy, data flow, state management |
| `MOCK-DATA-GUIDE.md` | Data models, seeds, relationships, reset procedure |
| `BUSINESS-LOGIC.md` | State machines, calculations, rules, invariants |
| `API-CONTRACT-DRAFT.md` | OpenAPI-style endpoint definitions |
| `BACKEND-INTEGRATION-GUIDE.md` | Adapter pattern, env, auth, testing |
| `DEMO-ACCOUNTS.md` | Credentials, roles, permissions |
| `TEST-REPORT.md` | Test results, coverage, known issues |
| `FINAL-STATUS.md` | Completion summary, handoff notes |

---

## Success Criteria (Definition of Done)

### Functional
- [ ] Landing page loads with role selection
- [ ] All 4 roles can login with demo credentials
- [ ] Patient: search, compare, save, view pharmacies, profile, settings, history, notifications
- [ ] Pharmacist: dashboard, inventory CRUD, marketplace, cart, orders, shipments, returns, suppliers, offers, reports, branches, employees
- [ ] Warehouse: dashboard, catalog CRUD, inventory, pricing, offers, orders, shipments, returns, customers, reports, settings
- [ ] Admin: dashboard, users, pharmacies, warehouses, medicines, orders, offers, analytics, logs, settings
- [ ] All operations update mock data consistently
- [ ] Route guards prevent unauthorized access
- [ ] RTL/EN toggle works globally
- [ ] Responsive on mobile/tablet/desktop

### Technical
- [ ] `npm run lint` passes with 0 errors
- [ ] `npm run build` succeeds
- [ ] `npm run test:e2e` passes all critical flows
- [ ] TypeScript strict mode (if migrated) or JSDoc types complete
- [ ] No console errors in production build
- [ ] localStorage namespaced per domain, no collisions

### Documentation
- [ ] All 11 .md files created and accurate
- [ ] API contract reflects implemented interfaces
- [ ] Demo accounts documented and working
- [ ] Business logic documented with diagrams

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| Timeline overrun | Time-box each phase; cut scope (reports, employees) before core features |
| Mock data complexity | Use factory functions; generate from single source of truth |
| RTL bugs | Design system tokens enforce direction; test every component in both dirs |
| Service abstraction leaks | ESLint rule: no direct mock imports in page components |
| State sync issues | Single source of truth per domain; events for cross-domain updates |
| Performance | Paginate all lists; virtualize tables >50 rows; memoize expensive computations |

---

## Notes for Implementation

1. **Preserve Existing Code** — Do not delete working patient/pharmacist pages. Extend and refactor.
2. **Incremental Migration** — Move to unified data layer gradually; keep old stores during transition.
3. **Design System First** — Build `components/ui/` library before new pages for consistency.
4. **Accessibility** — Every interactive element: keyboard accessible, ARIA labels, focus visible.
5. **Arabic-First** — All copy in Arabic; English as secondary. Test with long Arabic strings.
6. **Demo Transparency** — Every page shows "وضع تجريبي — بيانات وهمية" badge.
7. **No Backend Code** — No API routes, no database, no external services.
8. **Commit Often** — Small, focused commits with conventional messages.