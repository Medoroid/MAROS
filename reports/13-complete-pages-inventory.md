# MAROS — Complete Pages Inventory (Report 13)

**Date:** 2026-12-04
**Type:** Evidence-based inventory of pages/screens required by the complete MAROS vision versus what the repository actually contains.
**Method:** Direct inspection of `app/**`, `components/**`, `lib/**`, `package.json`, `next.config.mjs`, `.next/server/app-paths-manifest.json`, `tests/**`, `reports/01..08`, and the supplied marketing HTML. No assumption was taken from prior reports without re-verifying it in source.

---

## 1. Verified technical baseline (evidence)

| Item | Finding | Evidence |
|---|---|---|
| Framework | Next.js **16.4.6** App Router, React 19.3.0, Tailwind CSS v4 (Turbopack), JavaScript only (`jsconfig.json`, no `.tsx`) | `package.json:12-25`, `next.config.mjs`, `jsconfig.json` |
| Rendering config | `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true` | `next.config.mjs:4-11` |
| Compiled route count | **19 route entries**: 13 product pages, 5 auth/welcome pages, 2 system pages, 1 favicon route | `.next/server/app-paths-manifest.json:1-22` |
| API / server actions | **None.** No `app/api/**`, no `route.js` handlers, no database client, no ORM | `app/` tree scan; manifest has only `page`/`_not-found`/`_global-error`/favicon entries |
| State | Single client-side React context persisted to `localStorage` key `maros-state-v1` | `lib/store.jsx:13,174-203`, `components/providers.jsx:7-13` |
| Auth / roles | **None.** No session, no role field, no role routing, no protected routes. `/login` is a design-only form with a simulated success panel | `components/auth.jsx:164-237`, grep for `role`/`dashboard`/`admin` across `*.jsx` |
| Product roles present | **Patient only.** No pharmacist or warehouse user, entity, screen, or flow exists anywhere in source | `app/` tree; `lib/data.js:9-12` data model; `components/maros.jsx:72-78` nav |
| Catalog | 30 medicines, 10 pharmacies, 263 offers, 6 categories — all fictional demo data | `lib/data.js:15-110`; verified independently in `reports/06-demo-data-report.md` |
| Order model | `awaiting_rx / received / preparing / out / delivered` only; no pharmacy↔warehouse purchase-order entity | `lib/store.jsx:354-364`, `reports/06` §2 |
| E2E | 20 Playwright tests covering patient journey only; screenshots for 6 pages at 390/768/1440 | `tests/patient-journey.spec.js`, `tests/responsive.spec.js`, `reports/07` |
| Supplied landing HTML | **Not in the repository.** Found at `C:\Users\medo\Downloads\MAROS-landing-page-image-hero.html` (195,774 bytes) and a parent-directory copy `D:\مشروع التخرج\MAROS_Landing-e30d1e99.html` | filesystem search; file inspection |

---

## 2. Scope interpretation (important)

There are **two different scopes** visible in the evidence, and they must not be conflated:

1. **Implemented/approved build scope so far** — "patient interface only, design-only prototype", explicitly documented in `reports/01..08`. The UI repeatedly discloses that there is no backend, no payment, no real auth (`components/maros.jsx:89-97`, `components/account-screen.jsx:70-82`).
2. **Complete MAROS product vision** — defined in the audit brief and in the supplied landing page: three service roles (patient, pharmacist, warehouse manager) plus an administrator, and **two separate business workflows** (patient→pharmacy and pharmacy→warehouse). The landing HTML states this explicitly (`#journey`, `#roles`, `#roadmap` sections at lines 220-291).

This inventory uses **scope 2 as the target**, because the task asks whether the repository contains all pages required by the complete vision. Every item is also marked with its evidence-based scope status. Items that the documentation explicitly treats as out of scope (e.g. online payment, live courier GPS, alternative medicines) are marked **NOT REQUIRED** rather than counted as missing pages.

---

## 3. Canonical requirement IDs and status legend

Status legend (applied in report 14):
- **PASS** – route exists, reachable, frontend requirements implemented.
- **PARTIAL** – route exists but has gaps (states/actions/content incomplete or demo-only).
- **MISSING** – no route and no documented integration.
- **NEEDS VERIFICATION** – evidence insufficient to confirm.
- **BACKEND BLOCKED** – frontend exists but the feature cannot be real without backend.
- **NOT REQUIRED** – not part of the confirmed approved scope.

"Screen sufficiency" column: `page` = needs its own route; `section` = a dedicated page is unnecessary, a section/tab/modal on an existing page is sufficient.

---

## 4. Public pages (P-01 … P-08)

| ID | Page | Required? | Screen sufficiency | Expected route | Current state | Notes / evidence |
|---|---|---|---|---|---|---|
| P-01 | Landing page | Yes (vision + supplied HTML) | page | `/` or `/landing` | `/` is the patient home (`app/(app)/page.jsx`), not a marketing page | No marketing route in manifest. Supplied HTML is outside the repo (Downloads). |
| P-02 | About MAROS | Yes | section on landing page sufficient | `/#about` | Only in supplied HTML (`#about`, line 186) — absent from app | Do not create a separate route unless product wants one. |
| P-03 | How MAROS works | Yes | section on landing page sufficient | `/#journey` | Only in supplied HTML (`#journey`, line 220) — absent from app | Describes both workflows accurately. |
| P-04 | Contact / support | Not confirmed | section/footer sufficient | — | No evidence in PRD-derived reports or HTML | In-app help text exists in `components/account-screen.jsx:58-66`; `tel:19000` in order detail. Mark **NOT REQUIRED** pending confirmation. |
| P-05 | Login | Yes | page | `/login` | Exists, design-only | `app/login/page.jsx`, `components/auth.jsx:210-237`. |
| P-06 | Registration | Yes | page | `/signup` | Exists, design-only | `app/signup/page.jsx`. Generic patient form; no role choice. |
| P-07 | Forgot password | Yes | page | `/forgot-password` | Exists, design-only | `app/forgot-password/page.jsx`; no email sent. |
| P-08 | Reset password | Yes | page | `/reset-password` | Exists, design-only | `app/reset-password/page.jsx`; no real token check. |

**Public required items: 7** (P-04 excluded as NOT REQUIRED).

---

## 5. Patient pages (PT-01 … PT-18)

| ID | Page | Required? | Screen sufficiency | Expected route | Current state | Notes / evidence |
|---|---|---|---|---|---|---|
| PT-01 | Patient home | Yes | page | `/` | Exists | `app/(app)/page.jsx` + `components/home-screen.jsx`; search, categories, active-order tracker, pharmacy cards, map, "طلبتها قبل كده". |
| PT-02 | Medicine search | Yes | page | `/search` | Exists | `app/(app)/search/page.jsx` + `components/search-screen.jsx`; live suggestions, sort, availability filter. |
| PT-03 | Search results | Yes | section of PT-02 | `/search?q=` | Exists as PT-02 | Same route with query params — no separate page needed. |
| PT-04 | Medicine details | Yes | page | `/medicine/[id]` | Exists | `app/(app)/medicine/[id]/page.jsx` + `components/medicine-screen.jsx`. |
| PT-05 | Pharmacy details | Yes | page | `/pharmacy/[id]` | **Absent** | Pharmacy name/area/hours/distance/fee/ETA shown as plain text in `home-screen.jsx:100-127`, `medicine-screen.jsx:93-124`, `checkout-screen.jsx:105-110`, `order-detail-screen.jsx:186-195`; none is a link. |
| PT-06 | Nearby pharmacies / map | Yes | section of PT-01 | `/` (map section) | Partial | `components/PharmacyMap.jsx`; requires `NEXT_PUBLIC_GOOGLE_MAPS_KEY`, otherwise designed fallback. No dedicated route. |
| PT-07 | Cart | Yes | page | `/cart` | Exists | `components/cart-screen.jsx`; quantity limits, single-pharmacy rule, empty/missing states. |
| PT-08 | Checkout | Yes | page | `/checkout` | Exists | `components/checkout-screen.jsx`; cash/card-on-delivery only, no online payment. |
| PT-09 | Prescription upload | Yes | page | `/prescription/[id]` | Partial | `components/prescription-screen.jsx:83-118`; local object-URL preview only, no server upload/review. |
| PT-10 | Order confirmation | Yes | section of PT-12 | `/orders/[id]` | Exists as PT-12 | `placeOrder` redirects to the created order (`lib/store.jsx:301-330`); a separate confirmation page would be redundant. |
| PT-11 | Orders list | Yes | page | `/orders` | Exists | `components/orders-screen.jsx`. |
| PT-12 | Order details | Yes | page | `/orders/[id]` | Exists | `components/order-detail-screen.jsx`. |
| PT-13 | Order tracking | Yes | section of PT-12 | `/orders/[id]` | Exists | Status timeline at `order-detail-screen.jsx:150-182`. Live courier GPS is a separate backend feature, not required here. |
| PT-14 | Favorites | Yes | page | `/favorites` | Exists | `components/favorites-screen.jsx`. |
| PT-15 | Addresses | Yes | page + edit sub-page | `/addresses`, `/addresses/edit` | Exists | `components/addresses-screen.jsx`, `components/address-edit-screen.jsx`; manual entry only, GPS disclosed as unavailable. |
| PT-16 | Notifications | Yes | page | `/notifications` | Partial | `components/notifications-screen.jsx`; derived from local order state, no push channel. |
| PT-17 | Patient profile | Yes | page | `/account` | Partial | `components/account-screen.jsx:30-38` explicitly shows a guest state; no real user profile. |
| PT-18 | Account settings | Yes | section of PT-17 | `/account` | Partial | Account screen is a link hub with demo disclosure and reset; no dedicated settings page needed. |

**Patient required items: 18.**

---

## 6. Pharmacist pages (PH-01 … PH-17)

Every item below is **absent**: there is no `app/(pharmacist)/` tree, no pharmacist component, no warehouse-offer data, no purchase-order state, and no role navigation. The only "warehouse" concept in the supplied marketing HTML is a planned roadmap item (`MAROS-landing-page-image-hero.html:291`, label "مسار مخطط").

| ID | Page | Required? | Expected route | Current state | Intended source (proposed, not present) |
|---|---|---|---|---|---|
| PH-01 | Pharmacist login / registration | Yes | `/pharmacist/login`, `/pharmacist/signup` | MISSING | new `app/(pharmacist)/login/page.jsx`, `components/pharmacist-auth.jsx` |
| PH-02 | Pharmacist dashboard | Yes | `/pharmacist` | MISSING | new `app/(pharmacist)/page.jsx`, `components/pharmacist-dashboard.jsx` |
| PH-03 | Warehouse medicine search | Yes | `/pharmacist/search` | MISSING | new `components/pharmacist-search-screen.jsx` |
| PH-04 | Warehouse search results | Yes | `/pharmacist/search?q=` | MISSING | section of PH-03 |
| PH-05 | Medicine details + warehouse offers | Yes | `/pharmacist/medicine/[id]` | MISSING | new `components/pharmacist-medicine-screen.jsx` |
| PH-06 | Price comparison (warehouse offers) | Yes | section of PH-05 | MISSING | distinct from patient-side pharmacy offer comparison |
| PH-07 | Warehouse details | Yes | `/pharmacist/warehouse/[id]` | MISSING | new `components/warehouse-details-screen.jsx` |
| PH-08 | Purchase cart / order builder | Yes | `/pharmacist/purchase/cart` | MISSING | new `lib/purchase-store.jsx` + screen |
| PH-09 | Purchase order review | Yes | `/pharmacist/purchase/review` | MISSING | step in purchase flow / modal sufficient |
| PH-10 | Purchase order confirmation | Yes | section of PH-11 | MISSING | redirect to PH-11 |
| PH-11 | Purchase orders list | Yes | `/pharmacist/purchase-orders` | MISSING | new list screen |
| PH-12 | Purchase order details | Yes | `/pharmacist/purchase-orders/[id]` | MISSING | new detail screen |
| PH-13 | Purchase order status | Yes | section of PH-12 | MISSING | status timeline |
| PH-14 | Pharmacy profile | Yes | `/pharmacist/account` | MISSING | new screen |
| PH-15 | Pharmacy inventory | Conditional (landing HTML `#roles` assigns it to the pharmacist) | `/pharmacist/inventory` | MISSING | clarify: is it local pharmacy stock or warehouse stock? |
| PH-16 | Pharmacist account settings | Yes | section of PH-14 | MISSING | section sufficient |
| PH-17 | Pharmacist notifications | Yes | `/pharmacist/notifications` or section of PH-02 | MISSING | section sufficient |

**Pharmacist required items: 17. All MISSING.**

---

## 7. Warehouse pages (W-01 … W-18)

| ID | Page | Required? | Expected route | Current state | Intended source (proposed, not present) |
|---|---|---|---|---|---|
| W-01 | Warehouse login | Yes | `/warehouse/login` | MISSING | new auth mode |
| W-02 | Warehouse dashboard | Yes | `/warehouse` | MISSING | new `app/(warehouse)/page.jsx` |
| W-03 | Medicine inventory | Yes | `/warehouse/inventory` | MISSING | needs warehouse stock model |
| W-04 | Medicine catalog | Yes | `/warehouse/medicines` | MISSING | existing `lib/data.js` catalog is patient read-only |
| W-05 | Add medicine | Yes | `/warehouse/medicines/new` | MISSING | new form |
| W-06 | Edit medicine | Yes | `/warehouse/medicines/[id]/edit` | MISSING | new form |
| W-07 | Medicine details (warehouse view) | Yes | `/warehouse/medicines/[id]` | MISSING | new detail screen |
| W-08 | Stock management | Yes | section of W-03/W-07 | MISSING | section sufficient |
| W-09 | Pricing management | Yes | section of W-07 | MISSING | section sufficient |
| W-10 | Discounts and offers management | Yes | section of W-07 | MISSING | no discount field exists in `lib/data.js` offers |
| W-11 | Incoming purchase orders | Yes | `/warehouse/orders` | MISSING | no purchase-order entity in store |
| W-12 | Purchase order details | Yes | `/warehouse/orders/[id]` | MISSING | new detail screen |
| W-13 | Accept / reject order workflow | Yes | section of W-12 | MISSING | needs backend authority |
| W-14 | Order status management | Yes | section of W-12 | MISSING | patient `advanceStatus` is unrelated (demo only) |
| W-15 | Order history | Yes | section of W-11 with filter | MISSING | section sufficient |
| W-16 | Warehouse profile | Yes | `/warehouse/account` | MISSING | new screen |
| W-17 | Warehouse account settings | Yes | section of W-16 | MISSING | section sufficient |
| W-18 | Warehouse notifications | Yes | `/warehouse/notifications` or dashboard section | MISSING | section sufficient |

**Warehouse required items: 18. All MISSING.**

---

## 8. Shared / system pages and states (S-01 … S-09)

| ID | Item | Required? | Screen sufficiency | Current state | Evidence |
|---|---|---|---|---|---|
| S-01 | Role-based dashboard routing | Yes | cross-cutting | MISSING | no role field, no guard, single shell (`components/maros.jsx:101-205`, `app/(app)/layout.jsx:1-6`) |
| S-02 | Unauthorized access page | Yes | page | MISSING | no `app/unauthorized.jsx`; no role system to trigger it |
| S-03 | 404 page | Yes | page | Exists | `app/not-found.jsx:1-35`; designed Arabic RTL page |
| S-04 | Global error page | Yes | page | Exists | `app/error.jsx`, `app/global-error.jsx` (manifest lines 15, 16) |
| S-05 | Loading states | Yes | state | Exists | in-screen `ready` gates + `animate-pulse`; no route-level `loading.js` by documented decision (`reports/04` §5) |
| S-06 | Empty states | Yes | state | Exists | `Empty` used in cart, favorites, orders, notifications, addresses, search, prescription, medicine |
| S-07 | Access denied state | Yes | state/page | MISSING | no permission model exists |
| S-08 | Profile management | Yes | section | Partial | `components/account-screen.jsx` guest state only |
| S-09 | Notifications center | Yes | page/section | Partial | `components/notifications-screen.jsx` patient only, derived locally |

**Shared required items: 9.**

---

## 9. Totals

| Role | Required items | Existing | Complete | Partial | Missing | Not required |
|---|---:|---:|---:|---:|---:|---:|
| Public | 7 | 4 | 0 | 4 | 3 | 1 (contact) |
| Patient | 18 | 17 | 12 | 5 | 1 | 0 |
| Pharmacist | 17 | 0 | 0 | 0 | 17 | 0 |
| Warehouse | 18 | 0 | 0 | 0 | 18 | 0 |
| Shared / system | 9 | 6 | 4 | 2 | 3 | 0 |
| **Total** | **69** | **27** | **16** | **11** | **42** | **1** |

"Existing" counts routes/screens/states that exist in some form (including partial); "Complete" is a subset of existing.

No item was classified **NEEDS VERIFICATION** at inventory level: every status is backed by direct source or manifest evidence. Responsive-test coverage gaps are tracked separately in report 16 (they do not make a page "missing").

---

## 10. Key conclusions

1. The repository implements **only the patient side** of the three-interface vision.
2. All 17 pharmacist and all 18 warehouse items are **MISSING** — not partial, not backend-blocked-with-frontend. There is no frontend shell for either role.
3. A dedicated marketing landing page **does not exist** in the app; `/` is the patient app home. The supplied HTML is a well-structured single-page reference that lives outside the repository.
4. The only patient-side missing page is **pharmacy details**; pharmacy information exists only as inline text on four screens.
5. Authentication pages exist but are explicitly design-only; they do not provide role-based access for any of the three roles.
6. Shared system states (404, error, loading, empty) are complete for the patient app but there are no unauthorized/access-denied states because no permission model exists.
