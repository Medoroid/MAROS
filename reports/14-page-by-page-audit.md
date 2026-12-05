# MAROS — Page-by-Page Audit (Report 14)

**Date:** 2026-12-04
**Companion:** `reports/13-complete-pages-inventory.md` (canonical IDs P-xx / PT-xx / PH-xx / W-xx / S-xx).
**Rule applied:** a page is not PASS merely because a route exists. PASS requires route + reachable navigation + implemented frontend functionality + states. Mock/demo data is acceptable **for the current design-only scope** and is disclosed; it is not treated as production functionality.

## Status legend
**PASS** · **PARTIAL** · **MISSING** · **NEEDS VERIFICATION** · **BACKEND BLOCKED** · **NOT REQUIRED**

Column definitions: **Nav** = reachable from header/bottom nav/in-app links; **Func** = main frontend functionality; **Data** = real / mock / static; **BE** = depends on backend/API for production use; **Responsive** = evidence from code and/or Playwright.

---

## 1. Public pages

| ID | Page / Role | Expected route | Status | Exists / Actual route | Nav | Func | Data | BE | Responsive | Missing functionality | Pri | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| P-01 | Landing page / Public | `/` or `/landing` | **MISSING** | No marketing route. `/` = patient home | No | No | Static HTML exists outside repo | No (FE work) | HTML has responsive CSS, unverified in browser | Entire page: hero, about, journey, roles, roadmap, CTA | P0 | manifest `:2,12`; `app/(app)/page.jsx:8-10`; supplied `MAROS-landing-page-image-hero.html:128-303` |
| P-02 | About MAROS / Public | `/#about` (section acceptable) | **MISSING** (in app) | Only in supplied HTML `#about` | No | No | Static | No | HTML responsive | Not reachable from app | P2 | supplied HTML `:186-217`; no `app/about/**` |
| P-03 | How MAROS works / Public | `/#journey` (section acceptable) | **MISSING** (in app) | Only in supplied HTML `#journey` | No | No | Static | No | HTML responsive | Not reachable from app; only `/welcome` splash exists | P2 | supplied HTML `:220-258`; `components/welcome-splash.jsx` |
| P-04 | Contact / support / Public | — | **NOT REQUIRED** | No page | — | — | — | — | — | No documentation requires it; in-app help text exists instead | — | `components/account-screen.jsx:58-66`; `order-detail-screen.jsx:192` (`tel:19000`) |
| P-05 | Login / Public | `/login` | **PARTIAL** | Yes, `/login` | Yes (from `/account` CTA) | Client validation + simulated success only | Mock / no session | **Yes** — real auth | Needs verification (not in 390/768 sweep) | No role selection, no backend call, no session, no pharmacist/warehouse mode | P0 (vision) / P3 (current scope) | `app/login/page.jsx:8-10`; `components/auth.jsx:164-237` (`setTimeout` 850ms, "تأكيد تجريبي فقط") |
| P-06 | Registration / Public | `/signup` | **PARTIAL** | Yes, `/signup` | Yes (from login) | Simulated signup | Mock | **Yes** — real accounts | Needs verification | Same as P-05 | P0 (vision) / P3 (current scope) | `app/signup/page.jsx`; `components/auth.jsx:229-236` |
| P-07 | Forgot password / Public | `/forgot-password` | **PARTIAL** | Yes | Yes (login link) | Validation + "no email sent" panel | Mock | **Yes** — mail service | Needs verification | No email delivery | P1 (vision) / P3 (current scope) | `app/forgot-password/page.jsx`; `components/auth.jsx:185-190` |
| P-08 | Reset password / Public | `/reset-password` | **PARTIAL** | Yes | Yes (from forgot) | Validation + simulated success | Mock | **Yes** — token validation | Needs verification | No real token/session | P1 (vision) / P3 (current scope) | `app/reset-password/page.jsx`; `components/auth.jsx:191-196` |

---

## 2. Patient pages

| ID | Page / Role | Expected route | Status | Exists / Actual route | Nav | Func | Data | BE | Responsive | Missing functionality | Pri | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| PT-01 | Patient home | `/` | **PASS** | `app/(app)/page.jsx` | Yes (header + bottom nav) | Search, categories, active order, recent meds, pharmacy cards, map | Mock catalog + local order state | No (for prototype) | PASS 390/768/1440 (`reports/07` §4) | Demo-only data; no pharmacy detail link | P2 | `components/home-screen.jsx:12-176`; `artifacts/screenshots/home-*.png` |
| PT-02 | Medicine search | `/search` | **PASS** | `app/(app)/search/page.jsx` | Yes | Live suggestions, 3 sort modes, availability filter, recent searches, popular medicines | Mock catalog | No | PASS 390/768/1440 | None within prototype scope | — | `components/search-screen.jsx:110-271`; `tests/patient-journey.spec.js:15-27` |
| PT-03 | Search results | `/search?q=` | **PASS** | Same route as PT-02 | Yes | Query-driven result list | Mock catalog | No | PASS (same route) | No separate page needed | — | `components/search-screen.jsx:186-271` |
| PT-04 | Medicine details | `/medicine/[id]` | **PASS** | `app/(app)/medicine/[id]/page.jsx` | Yes (from search/recent/favorites) | Catalog fields, Rx badge, favorite, pharmacy offer comparison, add-to-cart, empty-offers state | Mock catalog | No | PASS 390/768/1440 | Pharmacy names are text, not links to PT-05 | P1 | `components/medicine-screen.jsx:13-138`; `artifacts/screenshots/medicine-*.png` |
| PT-05 | Pharmacy details | `/pharmacy/[id]` | **MISSING** | None | No | No | `pharmacies[]` fields exist but unused for a detail view | No (FE first; live data later) | N/A | Whole page: location, hours, contact, stocked medicines, offers, reviews if required | P0 | No `app/(app)/pharmacy/**`; grep of `href=` in `components/**` shows no pharmacy target; text-only usage at `home-screen.jsx:100-127`, `medicine-screen.jsx:93-124`, `checkout-screen.jsx:105-110`, `order-detail-screen.jsx:186-195` |
| PT-06 | Nearby pharmacies / map | Section of PT-01 | **PARTIAL** | Embedded on `/` only | Yes (home) | Map markers + pharmacy cards | Mock lat/lng | **Yes** — Google Maps key + geocoding | PASS (home) | No dedicated `/pharmacies` route; map shows designed fallback without `NEXT_PUBLIC_GOOGLE_MAPS_KEY`; no geolocation/delivery-zone check | P1 (FE) / P3 (BE) | `components/PharmacyMap.jsx:15-110`; `components/home-screen.jsx:96-129`; `reports/07` §5 |
| PT-07 | Cart | `/cart` | **PASS** | `app/(app)/cart/page.jsx` | Yes (header/bottom nav) | Qty edit, remove, MAX_QTY=3, single-pharmacy rule, totals, address link, missing/invalid line handling | Local store + mock offers | No | PASS 390/768/1440 | None within prototype scope | — | `components/cart-screen.jsx:13-153`; `tests/patient-journey.spec.js:29-55` |
| PT-08 | Checkout | `/checkout` | **PASS** | `app/(app)/checkout/page.jsx` | Yes (from cart/addresses) | Address, pharmacy, summary, Rx warning, cash/card-on-delivery, duplicate-submit guard, order creation | Local store + mock prices | **Yes** — real order/payment later | Partial evidence (1440 interaction; no 390/768 snapshot) | No online payment by design (not required); live stock confirmation | P3 (BE) | `components/checkout-screen.jsx:17-170`; `lib/store.jsx:301-330`; `tests/patient-journey.spec.js:57-92` |
| PT-09 | Prescription upload | `/prescription/[id]` | **PARTIAL** | `app/(app)/prescription/[id]/page.jsx` | Yes (from order detail when `awaiting_rx`) | Image pick, type/size validation, preview, remove, flag on order; explicit "no upload" copy | Local object URL only | **Yes** — secure upload + pharmacist review | Partial evidence (interaction at 1440) | No server upload, no storage, no pharmacist review queue | P0 (BE) | `components/prescription-screen.jsx:17-118`; `tests/patient-journey.spec.js:142-162` |
| PT-10 | Order confirmation | Section of PT-12 | **PASS** | Redirect to `/orders/[id]` after `placeOrder` | Yes (post-submit) | New order immediately visible with snapshot prices | Local store | **Yes** — real persistence later | Partial evidence | No standalone confirmation screen (not needed) | — | `lib/store.jsx:314-330`; `components/checkout-screen.jsx:67` |
| PT-11 | Orders list | `/orders` | **PASS** | `app/(app)/orders/page.jsx` | Yes (nav) | List with status badges, empty state | Local store | No | PASS 390/768/1440 | None within prototype scope | — | `components/orders-screen.jsx:14-50`; `artifacts/screenshots/orders-*.png` |
| PT-12 | Order details | `/orders/[id]` | **PASS** | `app/(app)/orders/[id]/page.jsx` | Yes (home tracker, list, notifications) | Timeline, copy ID, address, pharmacy, lines, smart reorder, not-found state | Local store + catalog | **Yes** — real order service later | Partial evidence | Live status updates (demo "advance status" button only) | P3 (BE) | `components/order-detail-screen.jsx:19-224`; `lib/store.jsx:289-298` |
| PT-13 | Order tracking | Section of PT-12 | **PASS** | Same as PT-12 | Yes | Status timeline for 5 known statuses | Local store | **Yes** — live tracking later | Partial evidence | No cancelled/rejected/late statuses; no live courier location (explicitly not required) | P3 (BE) | `components/order-detail-screen.jsx:150-182`; `lib/store.jsx:354-364` |
| PT-14 | Favorites | `/favorites` | **PASS** | `app/(app)/favorites/page.jsx` | Yes (header icon) | Add/remove, best-offer add-to-cart, persistence, empty state | Local store + mock offers | No | Partial evidence | None within prototype scope | — | `components/favorites-screen.jsx:11-60`; `tests/patient-journey.spec.js:105-117` |
| PT-15 | Addresses | `/addresses` + `/addresses/edit` | **PASS** | Both routes exist | Yes (checkout/cart/account) | CRUD, default selection, delete confirmation, validation, no-GPS disclosure | Local store | **Yes** — geocoding later | Partial evidence | No map pin selection / delivery-zone validation | P3 (BE) | `components/addresses-screen.jsx:14-112`, `components/address-edit-screen.jsx:17-120`; `tests/patient-journey.spec.js:119-140` |
| PT-16 | Notifications | `/notifications` | **PARTIAL** | `app/(app)/notifications/page.jsx` | Yes (header/mobile bell) | Derived list from orders, unread dot, mark-as-read, empty state | Local store | **Yes** — push service | Partial evidence | No real push, no external events, no notification preferences | P0 (BE) | `components/notifications-screen.jsx:14-41`; `lib/store.jsx:237` |
| PT-17 | Patient profile | `/account` | **PARTIAL** | `app/(app)/account/page.jsx` | Yes (bottom nav + header user icon) | Guest state, links, demo disclosure, reset demo | Local store only | **Yes** — real profile | PASS 390/768/1440 | No real user identity, contact info, preferences, order-history link hub only | P0 (BE) | `components/account-screen.jsx:22-111`; `artifacts/screenshots/account-*.png` |
| PT-18 | Account settings | Section of PT-17 | **PARTIAL** | Same as PT-17 | Yes | Demo reset, help/privacy text | Local | No (preferences BE later) | PASS (same route) | No notification preferences, language, accessibility (large text) settings | P2 | `components/account-screen.jsx:70-111` |

---

## 3. Pharmacist pages — all MISSING

For every row: **Exists = No**, **Actual route = none**, **Nav = not reachable**, **Func = none**, **Data = n/a** (no pharmacist/warehouse entity or purchase-order model exists: `lib/data.js:9-12`, `lib/store.jsx:68-77`), **BE = both frontend and backend required**, **Responsive = N/A**, **Priority = P0** for PH-01/PH-02/PH-03/PH-05/PH-08/PH-11 and **P1** for the rest, **Evidence = absence of `app/(pharmacist)/**` and `components/pharmacist-*` in the full tree scan + no `href` to any `/pharmacist*` path in `components/**`**.

| ID | Page | Expected route | Status | Missing functionality |
|---|---|---|---|---|
| PH-01 | Pharmacist login / registration | `/pharmacist/login` | **MISSING** | Whole screen; role-aware auth |
| PH-02 | Pharmacist dashboard | `/pharmacist` | **MISSING** | Whole screen; KPI cards, quick actions, navigation |
| PH-03 | Warehouse medicine search | `/pharmacist/search` | **MISSING** | Whole screen; search over warehouse catalog |
| PH-04 | Warehouse search results | `/pharmacist/search?q=` | **MISSING** | Result list (section of PH-03) |
| PH-05 | Medicine details + warehouse offers | `/pharmacist/medicine/[id]` | **MISSING** | Whole screen; per-warehouse price/stock/discount |
| PH-06 | Price comparison | Section of PH-05 | **MISSING** | Comparison table; patient-side pharmacy comparison is a different workflow |
| PH-07 | Warehouse details | `/pharmacist/warehouse/[id]` | **MISSING** | Whole screen; contact, terms, lead times |
| PH-08 | Purchase cart / order builder | `/pharmacist/purchase/cart` | **MISSING** | Whole screen + multi-medicine state model |
| PH-09 | Purchase order review | `/pharmacist/purchase/review` | **MISSING** | Review step; a modal/tab inside PH-08 is sufficient |
| PH-10 | Purchase order confirmation | Section of PH-11 | **MISSING** | Post-submit redirect/confirmation |
| PH-11 | Purchase orders list | `/pharmacist/purchase-orders` | **MISSING** | Whole screen with statuses |
| PH-12 | Purchase order details | `/pharmacist/purchase-orders/[id]` | **MISSING** | Whole screen |
| PH-13 | Purchase order status | Section of PH-12 | **MISSING** | Status timeline |
| PH-14 | Pharmacy profile | `/pharmacist/account` | **MISSING** | Whole screen |
| PH-15 | Pharmacy inventory | `/pharmacist/inventory` | **MISSING** | Whole screen; scope clarification required (own stock vs. supplier stock) |
| PH-16 | Pharmacist account settings | Section of PH-14 | **MISSING** | Preferences section |
| PH-17 | Pharmacist notifications | Section of PH-02 | **MISSING** | Notification list + badge |

Additional evidence: `components/maros.jsx:72-78` defines a five-item **patient-only** nav; `app/(app)/layout.jsx:4-6` applies one shell to every product route; the supplied landing page lists the pharmacist role and the planned supply workflow (`MAROS-landing-page-image-hero.html:270`, `:244-258`, `:291`).

---

## 4. Warehouse pages — all MISSING

For every row: **Exists = No**, **Nav = not reachable**, **Func = none**, **Data = none**, **BE = frontend + backend + database required**, **Responsive = N/A**, **Priority = P0** for W-01/W-02/W-03/W-04/W-11/W-13 and **P1** for the rest, **Evidence = no `app/(warehouse)/**`, no `components/warehouse-*`, no discount/warehouse-stock/purchase-order fields in `lib/data.js` or `lib/store.jsx`, no API routes in `.next/server/app-paths-manifest.json`**.

| ID | Page | Expected route | Status | Missing functionality |
|---|---|---|---|---|
| W-01 | Warehouse login | `/warehouse/login` | **MISSING** | Whole screen; role-aware auth |
| W-02 | Warehouse dashboard | `/warehouse` | **MISSING** | Whole screen |
| W-03 | Medicine inventory | `/warehouse/inventory` | **MISSING** | Whole screen; stock model |
| W-04 | Medicine catalog | `/warehouse/medicines` | **MISSING** | Whole screen; writable catalog |
| W-05 | Add medicine | `/warehouse/medicines/new` | **MISSING** | Form + validation |
| W-06 | Edit medicine | `/warehouse/medicines/[id]/edit` | **MISSING** | Form + validation |
| W-07 | Medicine details (warehouse) | `/warehouse/medicines/[id]` | **MISSING** | Detail screen |
| W-08 | Stock management | Section of W-03/W-07 | **MISSING** | Quantity editing, audit fields |
| W-09 | Pricing management | Section of W-07 | **MISSING** | Price editing |
| W-10 | Discounts and offers | Section of W-07 | **MISSING** | Discount model does not exist (`lib/data.js:11`) |
| W-11 | Incoming purchase orders | `/warehouse/orders` | **MISSING** | Whole screen + inbox state |
| W-12 | Purchase order details | `/warehouse/orders/[id]` | **MISSING** | Whole screen |
| W-13 | Accept / reject workflow | Section of W-12 | **MISSING** | Decision actions + backend authority |
| W-14 | Order status management | Section of W-12 | **MISSING** | Status transitions (patient `advanceStatus` is unrelated) |
| W-15 | Order history | Section of W-11 | **MISSING** | Filtered list |
| W-16 | Warehouse profile | `/warehouse/account` | **MISSING** | Whole screen |
| W-17 | Warehouse account settings | Section of W-16 | **MISSING** | Preferences section |
| W-18 | Warehouse notifications | Section of W-02 | **MISSING** | Notification list + badge |

---

## 5. Shared / system

| ID | Item | Expected | Status | Exists / Actual | Nav | Func | Data | BE | Responsive | Missing | Pri | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S-01 | Role-based dashboard routing | Root gating | **MISSING** | None | No | No | No role field | Yes | N/A | Role model, guards, redirects per role, cookie/session | P0 | `components/maros.jsx:101-205`; `components/providers.jsx:7-13`; grep `role`/`dashboard` finds only ARIA attributes |
| S-02 | Unauthorized access page | `/unauthorized` | **MISSING** | None | No | No | N/A | Yes | N/A | Whole page and trigger conditions | P1 | no `app/unauthorized*` in manifest |
| S-03 | 404 page | `app/not-found.jsx` | **PASS** | Yes | Via any bad route | Branded Arabic RTL, home/search CTAs | Static | No | PASS (verified HTTP 404 in `reports/02` §C) | None | — | `app/not-found.jsx:1-35` |
| S-04 | Global error page | `app/error.jsx`, `app/global-error.jsx` | **PASS** | Yes | Framework-triggered | `reset()` + home link; inline-token root fallback | Static | No | Needs verification | None | — | `app/error.jsx:13`; `app/global-error.jsx`; manifest `:15-16` |
| S-05 | Loading states | Per-screen | **PASS** | In-screen `ready` gates | N/A | Skeletons `animate-pulse` | N/A | No | PASS (screens) | Route-level `loading.js` intentionally absent (PPR/HTTP-contract decision) | — | `cart-screen.jsx:25`, `orders-screen.jsx:19`, etc.; `reports/04` §5 |
| S-06 | Empty states | Per-screen | **PASS** | `Empty` component used widely | N/A | Explicit copy + CTA | N/A | No | PASS | None | — | `components/maros.jsx` `Empty`; grep `<Empty` in 8 screens |
| S-07 | Access denied state | Permission-gated UI | **MISSING** | None | No | No | No permission model | Yes | N/A | Whole state; depends on S-01 | P1 | no permission checks in source |
| S-08 | Profile management | `/account` section | **PARTIAL** | Guest account screen | Yes | Links + demo disclosure + reset | Local | Yes (real identity) | PASS | No editable profile, no avatar, no preferences | P0 (BE) | `components/account-screen.jsx:30-111` |
| S-09 | Notifications center | `/notifications` | **PARTIAL** | Patient only | Yes | Derived local feed | Local | Yes (push) | Partial evidence | No pharmacist/warehouse equivalents; no push | P0 (BE) | `components/notifications-screen.jsx:14-41` |

---

## 6. Feature-level rows that are **BACKEND BLOCKED** (not counted as missing frontend pages)

These frontend affordances exist; they cannot become real without services. They are deliberately listed here so they are not double-counted as "missing pages".

| Feature | Where frontend exists | Required backend / service | Status |
|---|---|---|---|
| Real login / session for any role | `components/auth.jsx:210-237` | Auth service + token/session + user table | **BACKEND BLOCKED** |
| Patient order persistence & live stock | `lib/store.jsx:301-330` | Orders API + inventory DB + transaction | **BACKEND BLOCKED** |
| Prescription secure upload/review | `components/prescription-screen.jsx:83-118` | Signed upload + storage + pharmacist review queue (sensitive data) | **BACKEND BLOCKED** |
| Push notifications | `components/notifications-screen.jsx`, header bell | Push provider + event stream + preferences | **BACKEND BLOCKED** |
| Online payment | Not implemented (cash/card on delivery only) | Payment gateway — **not an approved requirement per docs** | **NOT REQUIRED** |
| Real map / geocoding / delivery zone | `components/PharmacyMap.jsx:15-38` | `NEXT_PUBLIC_GOOGLE_MAPS_KEY` + geocoding service | **BACKEND BLOCKED** |
| Live courier GPS tracking | Copy placeholder at `order-detail-screen.jsx:180-182` | Courier app + location stream — **not approved per docs** | **NOT REQUIRED** |
| Pharmacy↔warehouse purchase orders | None | Both frontends + backend + DB | **MISSING** (frontend absent, not backend-blocked) |

---

## 7. Status counts (consistent with report 13)

| Role | Required | Complete (PASS) | Partial | Missing | Needs verification | Not required |
|---|---:|---:|---:|---:|---:|---:|
| Public | 7 | 0 | 4 | 3 | 0 | 1 |
| Patient | 18 | 12 | 5 | 1 | 0 | 0 |
| Pharmacist | 17 | 0 | 0 | 17 | 0 | 0 |
| Warehouse | 18 | 0 | 0 | 18 | 0 | 0 |
| Shared | 9 | 4 | 2 | 3 | 0 | 0 |
| **Total** | **69** | **16** | **11** | **42** | **0** | **1** |

Note: several PASS rows are marked "Partial evidence" for responsive coverage. That is a **verification gap**, not a page-status downgrade; it is tracked in report 16. No page was marked NEEDS VERIFICATION because source + manifest + E2E evidence was sufficient to determine implementation status for every row.
