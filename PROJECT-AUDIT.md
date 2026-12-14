# MARO Project Audit Report

**Date:** 2026-12-10  
**Auditor:** AI Assistant (Senior Full-Stack Frontend Architect)  
**Project Root:** `D:\مشروع التخرج\maros`

---

## 1. Project Overview

MARO is a **Next.js 16** (App Router) web platform connecting patients, pharmacies, and medicine warehouses in Egypt. The project uses **React 19**, **Tailwind CSS v4**, and **Lucide React** for icons. All data is currently **mock/demo** — no backend integration exists yet.

### Tech Stack
| Layer | Technology |
|-------|------------|
| Framework | Next.js 16.4.6 (App Router, Turbopack) |
| Runtime | React 19.3.0 |
| Styling | Tailwind CSS v4 + Custom Design System (`maros-theme.css`) |
| State | Client-side Context + localStorage (two isolated stores) |
| Icons | Lucide React 1.59.0 |
| Notifications | Sonner 2.0.8 |
| Testing | Playwright 1.65.1 |
| Linting | ESLint 9 + Next.js config |

### Key Architectural Decisions
- **Two isolated demo domains**: Patient (customer-facing) + Pharmacist (B2B supply)
- **Service abstraction layer**: `MockPharmacistService` / `HttpPharmacistService` switchable via `NEXT_PUBLIC_DATA_MODE`
- **Deterministic mock data**: No randomness; prices, stock, offers computed from stable seeds
- **RTL-first**: Arabic UI with Cairo font, English with Outfit

---

## 2. Current Route Map

### Patient-Facing Routes (`/(app)/`)
| Route | Component | Status |
|-------|-----------|--------|
| `/` | `HomeScreen` | ✅ Working |
| `/search` | `SearchScreen` | ✅ Working |
| `/medicine/:id` | `MedicineScreen` | ✅ Working |
| `/cart` | `CartScreen` | ✅ Working |
| `/checkout` | `CheckoutScreen` | ✅ Working |
| `/orders` | `OrdersScreen` | ✅ Working |
| `/orders/:id` | `OrderDetailScreen` | ✅ Working |
| `/favorites` | `FavoritesScreen` | ✅ Working |
| `/account` | `AccountScreen` | ✅ Working |
| `/addresses` | `AddressesScreen` | ✅ Working |
| `/addresses/new` | `AddressEditScreen` | ✅ Working |
| `/addresses/:id/edit` | `AddressEditScreen` | ✅ Working |
| `/notifications` | `NotificationsScreen` | ✅ Working |
| `/prescription` | `PrescriptionScreen` | ✅ Working |
| `/login` | Auth flow | ✅ Working |
| `/signup` | Auth flow | ✅ Working |
| `/forgot-password` | Auth flow | ✅ Working |
| `/reset-password` | Auth flow | ✅ Working |
| `/welcome` | Welcome splash | ✅ Working |

### Pharmacist Portal Routes (`/pharmacist/`)
| Route | Component | Status |
|-------|-----------|--------|
| `/pharmacist` | Redirect to dashboard | ✅ Working |
| `/pharmacist/login` | `AuthScreen` | ✅ Working |
| `/pharmacist/forgot-password` | Auth flow | ✅ Working |
| `/pharmacist/dashboard` | `DashboardScreen` | ✅ Working |
| `/pharmacist/medicines` | `MedicinesScreen` | ✅ Working |
| `/pharmacist/compare` | `CompareScreen` | ✅ Working |
| `/pharmacist/purchase-cart` | `PurchaseCartScreen` | ✅ Working |
| `/pharmacist/orders` | `OrdersScreen` | ✅ Working |
| `/pharmacist/warehouses` | `WarehousesScreen` | ✅ Working |
| `/pharmacist/warehouses/:id` | `WarehouseDetailsScreen` | ✅ Working |
| `/pharmacist/notifications` | `NotificationsScreen` | ✅ Working |
| `/pharmacist/profile` | `ProfileScreen` | ✅ Working |
| `/pharmacist/patient-orders` | `PatientOrdersScreen` | ✅ Working |
| `/pharmacist/patient-orders/:id` | `PatientOrderDetailsScreen` | ✅ Working |
| `/pharmacist/order-success` | `OrderSuccessScreen` | ✅ Working |

### Missing Routes (Per Requirements)
| Portal | Missing Routes |
|--------|----------------|
| **Patient** | Saved medicines page, Search history page, Help/Support page, Settings page |
| **Pharmacist** | Inventory CRUD (add/edit/delete medicine), Suppliers page, Offers page, Shipments page, Returns page, Reports page, Employees page, Branch info page |
| **Warehouse** | **ENTIRE PORTAL MISSING** — Dashboard, Medicine Catalog, Inventory, Pricing, Offers, Orders, Shipments, Returns, Customers, Reports, Settings |
| **Super Admin** | **ENTIRE PORTAL MISSING** — Dashboard, Users, Pharmacies, Warehouses, Approvals, Global Medicine Catalog, Platform Orders, Platform Offers, Reports, Activity Logs, System Settings |
| **Shared** | Landing page (`/`) with role selection, Super Admin login (`/admin/login`) |

---

## 3. Data Architecture Audit

### Current Mock Data Structure

#### Patient Domain (`lib/data.js`)
- **30 medicines** with Arabic/English names, strengths, forms, categories
- **10 pharmacies** with locations, delivery fees, ETAs, hours
- **Offers**: Medicine × Pharmacy matrix with prices + stock states (in/low/out)
- **Deterministic algorithms** for stock, pricing, search

#### Pharmacist Domain (`lib/pharmacist/mock-data/`)
| File | Entities |
|------|----------|
| `medicines.js` | 40 medicines (30 shared + 10 extra categories: mental, diabetes, dermatology, eye, respiratory) |
| `warehouses.js` | 8 warehouses (1 inactive) |
| `offers.js` | Warehouse × Medicine offers with pricing, discounts, availability |
| `orders.js` | Seed purchase orders with status history |
| `categories.js` | 15 categories with Arabic labels |
| `notifications.js` | Seed notifications |
| `index.js` | Barrel export + demo credentials |

#### Repositories (`lib/pharmacist/repositories/`)
- **pharmacist-repository.js**: localStorage (`maros-pharmacist-v1`) with Immer-style draft mutations
- **patient-orders-repository.js**: localStorage (`maros-patient-orders-v1`)

#### Services (`lib/pharmacist/services/`)
- **MockPharmacistService**: Full CRUD for dashboard, medicines, warehouses, cart, orders, profile, notifications
- **HttpPharmacistService**: Stub for future API integration
- **Service factory** (`pharmacist-service.js`) switches via `DATA_MODE`

### Data Relationships (Current)
```
Medicine (40) ←→ Offer (n) ←→ Warehouse (8)
                    ↓
              Purchase Order (items reference offers)
                    ↓
              Notification (order_created, status_update)
```

### Gaps vs. Requirements
| Requirement | Current State |
|-------------|---------------|
| Patient search by active ingredient | ✅ Implemented |
| Patient search by manufacturer | ❌ Missing (only brand/generic) |
| Patient search by category | ✅ Via category filter |
| Patient price comparison | ✅ Via offers matrix |
| Pharmacy inventory CRUD | ❌ Read-only display |
| Warehouse marketplace comparison | ✅ CompareScreen exists |
| Purchase order workflow | ✅ Draft → Pending → Accepted → ... |
| Shipment tracking | ❌ Not implemented |
| Returns workflow | ❌ Not implemented |
| Offers management (warehouse) | ❌ Not implemented |
| Admin approvals | ❌ Not implemented |
| Global medicine catalog | ❌ Not implemented |
| Activity logs / audit trail | ❌ Not implemented |

---

## 4. Component Architecture Audit

### Shared Components (`components/`)
| Component | Purpose | Quality |
|-----------|---------|---------|
| `maros.jsx` | Logo, Btn, AppShell, Page, PageTitle, AddressPicker, StockBadge, RxBadge, MedicineThumb, Empty, Summary, useAddToCart | ✅ Well-designed, accessible |
| `home-screen.jsx` | Hero, search, pharmacy map, categories | ✅ Complete |
| `search-screen.jsx` | Medicine search with filters | ✅ Complete |
| `medicine-screen.jsx` | Medicine details + pharmacy offers | ✅ Complete |
| `cart-screen.jsx` | Cart with address selection | ✅ Complete |
| `checkout-screen.jsx` | Payment + prescription upload | ✅ Complete |
| `orders-screen.jsx` | Order history with status timeline | ✅ Complete |
| `order-detail-screen.jsx` | Order tracking | ✅ Complete |
| `favorites-screen.jsx` | Saved medicines | ✅ Basic |
| `account-screen.jsx` | Profile, addresses, demo reset | ✅ Complete |
| `addresses-screen.jsx` / `address-edit-screen.jsx` | Address CRUD | ✅ Complete |
| `notifications-screen.jsx` | Notification center | ✅ Complete |
| `prescription-screen.jsx` | Prescription upload | ✅ Basic |
| `welcome-splash.jsx` | Onboarding | ✅ Complete |
| `auth.jsx` | Login/signup forms | ✅ Complete |
| `PharmacyMap.jsx` | Map placeholder | ✅ Basic |

### Pharmacist Components (`components/pharmacist/`)
| Component | Purpose | Quality |
|-----------|---------|---------|
| `pharmacist-shell.jsx` | Sidebar + header + mobile nav | ✅ Excellent |
| `pharmacist-provider.jsx` | Context for session/cart/notifications | ✅ Complete |
| `patient-orders-provider.jsx` | Context for patient orders workflow | ✅ Complete |
| `dashboard-screen.jsx` | Metrics, recent orders, searches | ✅ Complete |
| `medicines-screen.jsx` | Search + filter medicines | ✅ Complete |
| `compare-screen.jsx` | Multi-warehouse price comparison | ✅ Complete |
| `purchase-cart-screen.jsx` | Cart for warehouse orders | ✅ Complete |
| `purchase-review-screen.jsx` | Order review before submit | ✅ Complete |
| `orders-screen.jsx` | Purchase order list | ✅ Complete |
| `order-details-screen.jsx` | Order detail + status actions | ✅ Complete |
| `warehouses-screen.jsx` | Warehouse list | ✅ Complete |
| `warehouse-details-screen.jsx` | Warehouse offers | ✅ Complete |
| `notifications-screen.jsx` | Pharmacist notifications | ✅ Complete |
| `profile-screen.jsx` | Pharmacy profile editor | ✅ Complete |
| `patient-orders-screen.jsx` | Patient order management | ✅ Complete |
| `patient-order-details-screen.jsx` | Patient order detail (large) | ✅ Complete |
| `status-timeline.jsx` | Order status visualization | ✅ Complete |
| `ph-dialog.jsx` | Accessible dialog primitive | ✅ Complete |
| `unauthorized-screen.jsx` | Auth guard | ✅ Complete |
| `ui.jsx` | Shared UI primitives | ✅ Good |

### Design System
- **DESIGN_TOKENS.json**: 162-line canonical token specification
- **DESIGN_SYSTEM.md**: Documentation
- **maros-theme.css**: Tailwind v4 theme implementation (210 lines)
- **globals.css**: Base imports + focus-visible + reduced-motion

**Assessment**: Design system is **production-grade**, consistent, and well-documented. RTL support is baked in. Color palette is professional (navy/teal/brand-blue).

---

## 5. State Management Audit

### Patient Store (`lib/store.jsx`)
- **localStorage key**: `maros-state-v1`
- **State**: cart, addresses, orders, favorites, seen (notification read state)
- **Features**: Sanitization on load, demo seed data, resetDemo(), cart pharmacy conflict detection
- **Max cart lines**: 40, max qty per line: 3

### Pharmacist Store (Repository)
- **localStorage key**: `maros-pharmacist-v1`
- **State**: session, cart, orders, notifications, reads, recentSearches, profile
- **Mutations**: Immer-style `writeState(draft => ...)`

### Patient Orders Store (Repository)
- **localStorage key**: `maros-patient-orders-v1`
- **State**: orders, notifications, reads

**Assessment**: Clean separation of concerns. Each domain has isolated storage. No cross-contamination risk.

---

## 6. Testing Audit

| Test File | Coverage |
|-----------|----------|
| `patient-journey.spec.js` | Home → search → medicine → cart → checkout → orders |
| `patient-orders.spec.js` | Pharmacist patient order workflow |
| `pharmacist-journey.spec.js` | Login → dashboard → search → compare → cart → order |
| `pharmacist-responsive.spec.js` | Mobile/desktop breakpoint tests |
| `responsive.spec.js` | General responsive checks |
| `verify-patient-orders.mjs` | Node script for data validation |

**Gap**: No tests for warehouse portal, admin portal, or new patient pages.

---

## 7. Critical Missing Features (Per Requirements)

### Phase 1: Shared Landing & Auth
- [ ] **Landing Page** (`/`) — Hero, platform explanation, role selection cards (Patient/Pharmacist/Warehouse), FAQ, footer
- [ ] **Role-based Auth Pages** — Separate login/register for each role
- [ ] **Demo Accounts** — Documented credentials for all roles
- [ ] **Route Guards** — Role-based navigation protection

### Phase 2: Patient Portal Enhancements
- [ ] Saved Medicines page (`/patient/saved-medicines`)
- [ ] Search History page (`/patient/search-history`)
- [ ] Notifications page (enhance existing)
- [ ] Settings page (`/patient/settings`)
- [ ] Help & Support page (`/patient/help`)

### Phase 3: Pharmacist Portal Enhancements
- [ ] **Inventory CRUD** — Add/Edit/Delete medicines in pharmacy inventory
- [ ] **Suppliers Page** — Warehouse relationship management
- [ ] **Offers Page** — View/manage warehouse offers
- [ ] **Shipments Page** — Track incoming shipments
- [ ] **Returns Page** — Create/manage return requests
- [ ] **Reports Page** — Inventory, purchases, supplier analytics
- [ ] **Branch Info Page** — Multi-branch support (demo)
- [ ] **Employees Page** — Staff management (demo)

### Phase 4: Warehouse Portal (NEW)
- [ ] **Layout** — Sidebar, header, breadcrumbs, profile, notifications
- [ ] **Dashboard** — Metrics, charts, recent activity
- [ ] **Medicine Catalog** — CRUD for warehouse medicine master data
- [ ] **Inventory Management** — Stock levels, batches, movements, reservations
- [ ] **Pricing Management** — Cost, selling price, discounts, price history
- [ ] **Offers Management** — Create/edit/activate/deactivate promotions
- [ ] **Pharmacy Orders** — Review, accept/reject, prepare, ship
- [ ] **Shipment Management** — Create shipments, track delivery
- [ ] **Returns Management** — Review, approve/reject, restock
- [ ] **Pharmacy Customers** — CRM for pharmacy accounts
- [ ] **Reports** — Sales, inventory, profitability, expiry
- [ ] **Settings** — Warehouse profile, branches, notifications

### Phase 5: Super Admin Portal (NEW)
- [ ] **Layout** — Admin shell with navigation
- [ ] **Overview Dashboard** — Platform-wide metrics
- [ ] **User Management** — CRUD, roles, status
- [ ] **Pharmacy Management** — Approvals, licensing, status
- [ ] **Warehouse Management** — Approvals, status, activity
- [ ] **Global Medicine Catalog** — Master data management
- [ ] **Platform Orders** — Cross-portal order visibility
- [ ] **Platform Offers** — Offer moderation
- [ ] **Reports & Analytics** — Growth, adoption, performance
- [ ] **Activity Logs** — Audit trail
- [ ] **System Settings** — Platform configuration

### Phase 6: Mock Data & Business Logic
- [ ] **Unified Data Layer** — `src/data/mock/` with all entities
- [ ] **Service Interfaces** — TypeScript interfaces for all services
- [ ] **Mock Services** — Implementation per domain
- [ ] **Adapters** — Mock → API switchable
- [ ] **Data Mode Config** — `MOCK` | `API`
- [ ] **Business Logic** — Stock reservation, order transitions, price calculations
- [ ] **Data Persistence** — localStorage/IndexedDB with relationships
- [ ] **Reset Demo Data** — Global reset functionality

### Phase 7: Backend Integration Prep
- [ ] **API Contract Draft** — OpenAPI-style documentation
- [ ] **Integration Guide** — How to swap mock for real API
- [ ] **Auth Strategy** — JWT/OIDC preparation

### Phase 8: QA & Documentation
- [ ] **E2E Tests** — Critical user flows for all portals
- [ ] **Build & Lint** — Clean passes
- [ ] **Documentation** — All 10 required .md files

---

## 8. Risk Assessment

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| Scope creep — too many portals | High | High | Phase-gated delivery; prioritize Patient + Pharmacist + Landing first |
| Mock data complexity | Medium | High | Modular data layer; factory functions for seeds |
| RTL/Responsive bugs | Medium | Medium | Design system tokens enforce consistency |
| Service abstraction leaks | Low | Low | Strict interface contracts; no direct mock imports in pages |
| Performance with large mock datasets | Low | Low | Pagination, virtualization, memoization |

---

## 9. Recommended Implementation Order

1. **Audit & Planning** (this document + IMPLEMENTATION-PLAN.md + ROUTE-MAP.md)
2. **Design System Hardening** — Ensure all tokens usable as utilities
3. **Landing Page & Role Selection** — Public entry point
4. **Auth System** — Unified auth context + role guards
5. **Patient Portal** — Complete missing pages
6. **Pharmacist Portal** — Complete missing pages
7. **Warehouse Portal** — Build from scratch
8. **Super Admin Portal** — Build from scratch
9. **Mock Data Architecture** — Refactor to unified layer
10. **Business Logic** — Wire all operations
11. **Backend Prep** — API contracts, adapter pattern
12. **QA & Docs** — Tests, build, documentation

---

## 10. Conclusion

The project has a **strong foundation**: excellent design system, clean service abstraction, working patient + pharmacist portals with deterministic mock data. The main gaps are:
1. **No public landing page** — users enter directly at `/` or `/pharmacist`
2. **Warehouse & Admin portals missing entirely**
3. **Patient portal incomplete** — missing settings, saved items, history pages
4. **Pharmacist portal incomplete** — missing inventory CRUD, shipments, returns, reports
5. **No unified mock data layer** — two separate domains with some shared data
6. **No role-based auth/routing** — demo credentials only

**Recommendation**: Proceed with phased implementation starting with Landing + Auth, then complete Patient/Pharmacist, then build Warehouse/Admin from scratch using the established patterns.