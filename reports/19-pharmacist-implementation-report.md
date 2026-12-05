# MAROS — Pharmacist Interface Implementation Report (Report 19)

**Date:** 2026-12-04
**Scope:** Complete pharmacy → warehouse purchasing interface. The patient interface and all patient data models were left untouched. No backend, no external integrations, no payment, no real warehouse communication.

---

## 1. Implemented routes

| Route | Screen | Purpose |
|---|---|---|
| `/pharmacist` | redirect → `/pharmacist/dashboard` | Entry point |
| `/pharmacist/login` | Demo pharmacist login | Isolated from patient `/login` |
| `/pharmacist/forgot-password` | Demo password recovery | Explicitly no email sent |
| `/pharmacist/dashboard` | Dashboard | Derived metrics, recent orders, searches, recommended offers, awaiting orders, quick actions, notifications |
| `/pharmacist/medicines` | Warehouse medicine search | Text, category, form, warehouse, price, availability, Rx filters; 4 sort modes |
| `/pharmacist/medicines/[id]` | Medicine details + offers | Full identity, all warehouse offers, per-offer quantity, add to cart |
| `/pharmacist/compare` | Price comparison | Side-by-side offers, best price / highest quantity flags, add to cart |
| `/pharmacist/purchase-cart` | Purchase order builder | Single-warehouse cart, quantity edit, stock/min validation, totals |
| `/pharmacist/purchase-cart/review` | Order review | Parties, items, prices, discounts, notes, guarded confirm |
| `/pharmacist/order-success/[id]` | Confirmation | Local order id, totals, links to details |
| `/pharmacist/orders` | Purchase orders list | Search by number, warehouse/status filters, sorting, load-more |
| `/pharmacist/orders/[id]` | Order details | Price snapshots, notes, status timeline, allowed demo transitions with confirmation |
| `/pharmacist/warehouses` | Warehouse directory | Search/filter by name/area/status, offer counts |
| `/pharmacist/warehouses/[id]` | Warehouse details | Profile, fictional contact, in-catalog search, offers |
| `/pharmacist/profile` | Pharmacy profile | Editable demo fields, local save, demo reset |
| `/pharmacist/notifications` | Notification center | Derived events, read/unread, mark one/all read |

All routes appear in the compiled manifest; the dashboard route group uses a client-side demo guard that renders an explicit unauthorized state for visitors without a session.

---

## 2. Main components

| Area | Files |
|---|---|
| Provider / guard / shell | `components/pharmacist/pharmacist-provider.jsx`, `pharmacist-shell.jsx`, `unauthorized-screen.jsx` |
| Shared primitives | `components/pharmacist/ui.jsx` (`PhPanel`, `PhButton`, `PhBadge`, `PhStatusBadge`, `PhStockBadge`, `PhTable`, `PhEmpty`, skeletons, fields, `PhNotice`, `PhPageHead`) |
| Auth | `components/pharmacist/auth-screen.jsx` |
| Screens | `components/pharmacist/dashboard-screen.jsx`, `medicines-screen.jsx`, `medicine-details-screen.jsx`, `compare-screen.jsx`, `purchase-cart-screen.jsx`, `purchase-review-screen.jsx`, `order-success-screen.jsx`, `orders-screen.jsx`, `order-details-screen.jsx`, `status-timeline.jsx`, `warehouses-screen.jsx`, `warehouse-details-screen.jsx`, `profile-screen.jsx`, `notifications-screen.jsx` |
| Route wrappers | `app/pharmacist/**` (route group `(dashboard)` holds the shell; auth pages sit outside it) |

The shell uses the existing MAROS tokens (`bg-navy`, `bg-card`, `text-muted-foreground`, `bg-soft-blue`, `bg-teal`, etc.), Cairo/Outfit fonts from `app/layout.js`, and the existing `cn()` helper. It adds a desktop sidebar, sticky header with notification and profile menus, a mobile top bar with a visible demo indicator, a mobile drawer, and a 4-item bottom bar. Layouts are RTL and use logical properties (`ms-`, `start`, `end`).

**Cache Components note:** every pharmacist page segment exports `instant = false` (the demo interface loads its data from a client-side store behind a client guard, so navigations intentionally block). Without the per-page opt-out, Next.js 16 instant-navigation validation reports `instant-unrendered-segment` and drops the page segment in dev. An ancestor layout opt-out alone did not suppress the per-page validation.

---

## 3. User flows (all verified by E2E)

1. **Access:** `/pharmacist/login` → fill demo credentials (one-click fill button) → dashboard. Unauthenticated access to any dashboard route shows the unauthorized state.
2. **Discover:** dashboard → `/pharmacist/medicines` → filter/sort → `/pharmacist/medicines/[id]` → offers.
3. **Compare:** `/pharmacist/compare` → select medicine → best-price and highest-quantity flags → add an offer.
4. **Build:** add offers → `/pharmacist/purchase-cart` → change quantities, remove, clear → single-warehouse rule enforced by the service.
5. **Submit:** `/purchase-cart/review` → notes → confirm (synchronous `busyRef` guard) → `/order-success/[id]`.
6. **Track:** `/pharmacist/orders` → `/orders/[id]` → status timeline → allowed demo transition with explicit confirmation → notification generated.
7. **Administer:** `/pharmacist/warehouses` → details; `/pharmacist/profile` → edit + save; `/pharmacist/notifications` → read/mark all.

---

## 4. Mock data structure

Centralized under `lib/pharmacist/` — **no dataset is imported by any UI component**:

```
lib/pharmacist/
  types.js                       JSDoc domain contract + DATA_MODE + demo credentials
  mock-data/
    categories.js                11 categories (6 shared with patient catalog + 5 new)
    medicines.js                 40 medicines (30 mapped from patient identities + 10 new)
    warehouses.js                8 fictional warehouses
    offers.js                    120 deterministic offers (3 per medicine)
    orders.js                    12 seeded purchase orders with price snapshots + history
    pharmacy.js                  1 demo pharmacy profile
    notifications.js             5 seeded notifications derived from orders
    index.js                     single export point + validateDataset() integrity check
  services/
    pharmacist-service.js        provider factory (DATA_MODE=mock|http)
    mock-pharmacist-service.js   active async implementation
    http-pharmacist-service.js   inactive real-API adapter skeleton
  repositories/
    pharmacist-repository.js     localStorage adapter (maros-pharmacist-v1)
  utils/
    pricing.js order-status.js validation.js
  hooks/
    use-async-data.js            loading/error/reload hook
```

**Integrity rules enforced in code:** every offer references an existing medicine and warehouse; IDs are unique and stable; quantities are non-negative; discount implies `originalPrice > price`; every order references a valid warehouse, medicine and offer; `subtotal`, `discountTotal` and `total` are computed from line items, never hand-written. `validateDataset()` runs at module load in development and warns on any inconsistency.

**Dataset shape:** 40 medicines · 8 warehouses · 120 offers · 12 orders · 5 notifications · 1 pharmacy profile. Intentional edge cases: out-of-stock medicines (`m1`, `m14`, `m27`), one inactive warehouse (`w8`), low-stock and discounted offers, and all 8 supported order statuses represented in the seed set.

---

## 5. Demo credentials and persistence

- **Email:** `demo@pharmacy.example`
- **Password:** `demo1234`
- One-click fill button on the login screen; both values are also printed in a clearly labelled demo panel.
- Persistence key: `maros-pharmacist-v1` (separate from the patient `maros-state-v1`). It stores session, cart, profile edits, orders (seed + created), notification read flags and recent searches.
- Refresh persistence verified by E2E; `/pharmacist/profile` has a two-step "reset demo data" action that removes only this key.
- All mutations are async methods on the service, so replacing the provider does not change components.

---

## 6. Known limitations

- No real authentication, session cookie or authorization; the guard is client-side and demo-only.
- No backend, API routes, database or external service; nothing is sent to warehouses.
- Status changes are explicitly labelled simulations; notifications are derived from local events (no push).
- Contact details use reserved `demo.example` addresses and non-routable fictional phone numbers.
- No online payment, courier tracking, SMS/WhatsApp, real-time inventory sync or supplier messaging — all out of scope.
- Warehouse orders and patient orders are separate models; patient checkout logic was not reused.
- The `HttpPharmacistService` is a documented skeleton, not a working API client; cart/recent-search endpoints still need mapping (see report 20).
- "Warehouse inventory management" belongs to the warehouse interface and was intentionally not implemented here.
