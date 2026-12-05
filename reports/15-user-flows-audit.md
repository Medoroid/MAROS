# MAROS — User Flows Audit (Report 15)

**Date:** 2026-12-04
**Method:** Step-by-step trace through routes, links, buttons, state transitions and data sources. A step only counts as "existing" when a route/component can be named and the action is wired in code.

---

## 0. Flow summary

| Flow | Steps existing | Steps missing | Status | Main blocker |
|---|---:|---:|---|---|
| Patient → Pharmacy | 9 / 10 | 1 page + several states | **PARTIAL** | No pharmacy-details page; all data local/mock |
| Pharmacist → Warehouse | **0 / 11** | 11 | **MISSING** | No pharmacist interface exists at all |
| Warehouse order handling | **0 / 8** | 8 | **MISSING** | No warehouse interface exists at all |

The two business processes are independent: the patient order (`lib/store.jsx` → `orders[]`) and the pharmacy purchase order do **not** share a model. There is no purchase-order entity anywhere in source, so no flow accidentally merges them — but the second process has no implementation either.

---

## 1. Patient flow: Home → Search → Medicine → Pharmacy → Cart → Checkout → Rx → Confirm → Details → Status

### 1.1 Step trace

| # | Expected step | Existing? | Route / component | What actually works | Gap / issue |
|---|---|---|---|---|---|
| 1 | Home | ✅ | `/` → `components/home-screen.jsx` | Search box, categories, active order tracker, "طلبتها قبل كده", pharmacy cards, map | Pharmacy cards are non-clickable; map needs a Google key |
| 2 | Search | ✅ | `/search` → `components/search-screen.jsx` | Live suggestions, sort (speed/distance/price), availability filter, recent searches, popular medicines | All results come from mock catalog |
| 3 | Medicine details | ✅ | `/medicine/[id]` → `components/medicine-screen.jsx` | Catalog fields, Rx badge, favorite, **pharmacy offer comparison** (price, stock, fee, ETA, distance), add-to-cart | Pharmacy names are plain text; no link to step 4 |
| 4 | **Select pharmacy / pharmacy details** | ⚠️ Partial | No route; info inline on home, medicine, checkout, order detail | User can choose a pharmacy **offer** (add-to-cart from a specific pharmacy) | **No `/pharmacy/[id]` page**. "View pharmacy details and location" from the vision is not fulfilled. Map has markers only. |
| 5 | Cart | ✅ | `/cart` → `components/cart-screen.jsx` | Qty ±, delete, MAX_QTY=3, single-pharmacy enforcement, totals, address link, invalid/out-of-stock line handling | No live stock |
| 6 | Checkout | ✅ | `/checkout` → `components/checkout-screen.jsx` | Address selection/change, pharmacy summary, Rx warning, cash/card-on-delivery toggle, duplicate submit guard | No real payment (by design); no online card charge |
| 7 | Prescription (when required) | ⚠️ After order | `/prescription/[id]` → `components/prescription-screen.jsx` | Image pick, type/size validation, preview, remove, sets `rxUploaded` flag | Reachable only **after** order creation from the `awaiting_rx` order; there is no pre-checkout Rx condition. No upload/review. |
| 8 | Confirm order | ✅ (integrated) | `lib/store.jsx:301-330` `placeOrder()` | Price snapshot, unique `MR-…` id, validation, redirect to `/orders/[id]` | No separate confirmation screen (not needed); no backend persistence |
| 9 | Order details | ✅ | `/orders/[id]` → `components/order-detail-screen.jsx` | Timeline, copy id, address, pharmacy, lines, reorder, not-found state | Statuses local only |
| 10 | Order status / tracking | ✅ (timeline) | Same as step 9 | 5 statuses, ETA copy; demo button "نموذج تجريبي: تحريك الطلب للحالة التالية" | No real status events; no live courier location (explicitly not approved). Missing cancelled/rejected/late states for full vision. |

### 1.2 Broken navigation / dead ends

- **No pharmacy detail navigation.** grep of all `href=` in `components/**` yields no `/pharmacy…` target. Pharmacy entities have no detail route.
- **Prescription flow is reactive, not proactive.** `checkout-screen.jsx:138` warns that Rx will be requested after confirmation; the actual upload screen is only linked from `order-detail-screen.jsx:142` when status is `awaiting_rx`. This matches the documented design but is a notable UX gap versus "Upload prescriptions when required" in the vision.
- **Demo "advance status" button** (`order-detail-screen.jsx:172-179`) is the only state-transition control; it is explicitly labelled as a demo, so it is not a real pharmacy action.
- **`/login` does not lead anywhere role-specific.** Its success panel returns to `/`; there is no patient dashboard behind auth (`components/auth.jsx:172-197`).
- **Map fallback.** Without `NEXT_PUBLIC_GOOGLE_MAPS_KEY`, `PharmacyMap` renders "تعذّر تحميل الخريطة دلوقتي" (`components/PharmacyMap.jsx:103-107`). Navigation is not broken, but location functionality is absent.

### 1.3 Data dependencies

- Catalog: `lib/data.js` — 30 medicines, 10 pharmacies, 263 offers, 6 categories; all fictional.
- State: `lib/store.jsx` + `localStorage:maros-state-v1` — cart, addresses, orders, favorites, seen flags.
- E2E proof: 20/20 patient tests pass (`tests/patient-journey.spec.js`, `tests/responsive.spec.js`, `reports/07`), including order creation, duplicate-submit guard, MAX_QTY, favorites, addresses, prescription preview, notifications and demo reset.

### 1.4 Verdict

**PARTIAL.** The purchase flow is logically complete end-to-end as a **front-end prototype**, verified by E2E. The one missing page is pharmacy details (PT-05). Everything else that is incomplete is either backend-dependent (real stock/order/payment/upload/push) or explicitly out of scope.

---

## 2. Pharmacist flow: Login → Dashboard → Search warehouses → Compare offers → Select medicines → Build PO → Review → Submit → Orders → Details → Status

### 2.1 Step trace

| # | Expected step | Existing? | Evidence |
|---|---|---|---|
| 1 | Pharmacist login | ❌ | Only the generic patient `/login` design form exists (`components/auth.jsx`); no role selector, no `/pharmacist/login` |
| 2 | Pharmacist dashboard | ❌ | No `app/(pharmacist)/**`; single shell is patient-only (`app/(app)/layout.jsx`) |
| 3 | Search warehouses | ❌ | No warehouse entity in `lib/data.js` (only `pharmacies[]` for the patient side) |
| 4 | Compare warehouse offers / prices / discounts | ❌ | `offers[]` links medicines to **patient-facing pharmacies**, not warehouses; no discount field |
| 5 | Warehouse details | ❌ | No component or route |
| 6 | Select medicines / build purchase order | ❌ | No purchase cart or multi-line purchase state in `lib/store.jsx` |
| 7 | Review purchase order | ❌ | No review step |
| 8 | Submit purchase order | ❌ | No `placePurchaseOrder` action; `placeOrder()` creates a **patient** order only |
| 9 | Purchase orders list | ❌ | No `purchaseOrders` collection |
| 10 | Purchase order details | ❌ | No detail screen |
| 11 | Purchase order status | ❌ | No status model for purchase orders |

### 2.2 Supporting evidence of absence

- `.next/server/app-paths-manifest.json` lists 19 routes; none contains `pharmacist`, `warehouse`, `purchase`, or `admin`.
- `components/maros.jsx:72-78` — the only navigation array has 5 patient links.
- `lib/data.js:9-12` documents the entire data model; no warehouse or purchase-order shape.
- `tests/**` contains only `patient-journey.spec.js` and `responsive.spec.js`.
- The supplied marketing HTML acknowledges this honestly: the supply path is labelled "مسار مخطط" (planned) and "يحتاج إلى استكمال دعمه في الـBackend" (`MAROS-landing-page-image-hero.html:291`).

### 2.3 Verdict

**MISSING — 0 of 11 steps exist.** This is a **frontend-first** gap: do not classify it as "backend blocked" because no page, form, navigation entry, or data shape exists in the frontend. Backend work cannot begin productively before the interfaces and models are defined.

---

## 3. Warehouse flow: Login → Dashboard → Manage medicines → Inventory/offers → Receive PO → Review → Accept/Reject → Update status

### 3.1 Step trace

| # | Expected step | Existing? | Evidence |
|---|---|---|---|
| 1 | Warehouse login | ❌ | No warehouse role in `components/auth.jsx` |
| 2 | Warehouse dashboard | ❌ | No `app/(warehouse)/**` |
| 3 | Manage medicine catalog (add/edit) | ❌ | `lib/data.js` `medicines[]` is a static exported array; no CRUD UI, no writable model |
| 4 | Manage stock quantities | ❌ | `offers[].stock` is a computed demo value (`demoStock`, `lib/data.js:92-98`), not editable |
| 5 | Manage prices | ❌ | `base`/`delta` constants are static (`lib/data.js:74-80`) |
| 6 | Manage discounts/offers | ❌ | No discount field in any model |
| 7 | Receive incoming pharmacy PO | ❌ | No purchase-order entity or inbox |
| 8 | Review / accept / reject | ❌ | No decision UI or authority model |
| 9 | Update order status | ❌ | `advanceStatus` (`lib/store.jsx:289-298`) only mutates **patient** orders and is exposed as a patient demo button |
| 10 | Order history | ❌ | Patient `orders[]` is a different business process and must not be reused |
| 11 | Warehouse profile/settings/notifications | ❌ | No warehouse account concept |

### 3.2 Verdict

**MISSING — 0 of 8–11 steps exist.** Same classification as the pharmacist flow: frontend absent, therefore not "backend blocked". The landing page lists the warehouse manager role and an admin role (`MAROS-landing-page-image-hero.html:274-278`) but the roadmap marks supply-chain support as planned (`:291`).

---

## 4. System / cross-role flow

| Expected step | Existing? | Evidence |
|---|---|---|
| Role selection after login | ❌ | `components/auth.jsx` has no role field; only one generic form |
| Dashboard routing by role | ❌ | No guard in `app/layout.js` or `app/(app)/layout.jsx` |
| Unauthorized / access denied | ❌ | No `app/unauthorized.jsx`, no permission checks |
| Shared session across roles | ❌ | `components/providers.jsx` provides only the patient `StoreProvider` |
| Cross-role notifications | ❌ | Only patient notifications derived from patient orders |

**Verdict: MISSING.**

---

## 5. Buttons without meaningful (production) actions

| Button / control | Location | Actual behavior | Assessment |
|---|---|---|---|
| Login / Signup / Forgot / Reset submit | `components/auth.jsx:303-315` | 850 ms delay then "اكتملت التجربة" panel | Honest demo; no real action. Acceptable in design-only scope, incomplete against full vision |
| "نموذج تجريبي: تحريك الطلب للحالة التالية" | `components/order-detail-screen.jsx:172-179` | Calls local `advanceStatus` | Explicitly demo-labelled; not a pharmacy/warehouse action |
| "اتصل بالصيدلية" | `components/order-detail-screen.jsx:192` | `tel:19000` hard-coded | Not tied to a pharmacy record (no phone field in `pharmacies[]`) |
| Map markers | `components/PharmacyMap.jsx:80-94` | Info window with name/area/status | Works only with a Google Maps key; otherwise designed failure panel |
| Pharmacy cards on home | `components/home-screen.jsx:100-127` | Plain `<div>`, no click handler | Missing pharmacy-details navigation |
| Landing HTML CTAs | supplied HTML `:116,143,303` | `href="#journey"` / `#home` anchors only; no auth links | Would need wiring to `/login`, `/signup` during integration |

No other buttons were found to be inert: cart, favorites, addresses, checkout, prescription, reorder, copy-id, search/sort/filter and notification actions are all wired to local state.

---

## 6. Recommended flow-level fixes (order)

1. **Add PT-05 pharmacy details** and link from home cards, medicine offer cards, checkout and order detail — closes the only broken patient transition. (`app/(app)/pharmacy/[id]/page.jsx`, `components/pharmacy-screen.jsx`.)
2. **Define role model + guard** before building dashboards — `lib/auth.jsx` (role), `app/(app)/layout.jsx` gate, `app/unauthorized.jsx`. Otherwise three role flows will collide.
3. **Build pharmacist flow as one route group** (`app/(pharmacist)/…`) with its own shell mirroring `components/maros.jsx` `AppShell` patterns but role-specific nav.
4. **Build warehouse flow** (`app/(warehouse)/…`) with CRUD forms and a purchase-order inbox distinct from patient `orders[]`.
5. **Wire backend last** per report 17: auth → shared catalog/stock → patient orders → purchase orders → upload → push → maps.

---

## 7. Flow verdicts

| Flow | Status | One-line reason |
|---|---|---|
| Patient → Pharmacy | **PARTIAL** | End-to-end demo verified, but pharmacy details page absent and all data local |
| Pharmacist → Warehouse | **MISSING** | Zero screens, zero state, zero routes |
| Warehouse order handling | **MISSING** | Zero screens, zero state, zero routes |
| Role-based system flow | **MISSING** | No roles, no session, no guards |
