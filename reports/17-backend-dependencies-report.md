# MAROS — Backend Dependencies Report (Report 17)

**Date:** 2026-12-04
**Rule:** A missing frontend page is never classified as a backend issue. A frontend that exists but cannot fulfill its advertised function without a service is classified as **BACKEND BLOCKED**, separately from any frontend work still needed.

Classification codes (from the audit brief):
1. **FE** — Frontend implementation missing.
2. **BE** — Backend/API required.
3. **DB** — Database/data model required.
4. **EXT** — External service required.
5. **FE+BE** — Frontend and backend both required.
6. **CLARIFY** — Requirements need clarification.

---

## 1. Confirmed infrastructure baseline

| Fact | Evidence |
|---|---|
| No API routes, no server actions, no database client, no ORM | `.next/server/app-paths-manifest.json` (19 entries, only pages + favicon); `package.json:12-25` has no DB/SDK dependencies |
| All state in one browser-local store | `lib/store.jsx:13` (`maros-state-v1`), `:174-203` (provider/effects) |
| Catalog is a static export | `lib/data.js:15-110` — `pharmacies`, `medicines`, `offers`, `categories` |
| Auth is a simulated form | `components/auth.jsx:210-237` — 850 ms delay, success panel, no session |
| Maps need an external key | `components/PharmacyMap.jsx:21-35` |
| No role model | grep of `role`/`dashboard`/`admin` in `*.jsx` yields only ARIA attributes and patient copy |

---

## 2. Features blocked by backend / external services (frontend exists)

| # | Feature | Frontend evidence | Missing service / model | Codes | Status |
|---|---|---|---|---|---|
| B-01 | Real authentication & session (any role) | `components/auth.jsx:210-237` | Auth API, token/session, user accounts | BE, DB | **BACKEND BLOCKED** |
| B-02 | Patient order persistence & live status | `components/checkout-screen.jsx:67`, `lib/store.jsx:301-330` | Orders API + stock reservation + real status events | BE, DB | **BACKEND BLOCKED** |
| B-03 | Live stock / price / availability | `lib/data.js:74-110` static `base`/`delta`/`demoStock` | Inventory service + per-pharmacy price feed | BE, DB | **BACKEND BLOCKED** |
| B-04 | Prescription secure upload & pharmacist review | `components/prescription-screen.jsx:83-118` (object URL only) | Signed upload, encrypted storage, review queue, access control for health data | BE, DB, EXT | **BACKEND BLOCKED** |
| B-05 | Push notifications | `components/notifications-screen.jsx:14-41`, header bell | Push provider, event stream, notification preferences | BE, EXT | **BACKEND BLOCKED** |
| B-06 | Google Maps / geocoding / delivery-zone validation | `components/PharmacyMap.jsx:15-38`, `components/address-edit-screen.jsx:117-120` | `NEXT_PUBLIC_GOOGLE_MAPS_KEY`, geocoding API, delivery-zone polygon service | EXT, BE | **BACKEND BLOCKED** |
| B-07 | Real patient profile / account settings | `components/account-screen.jsx:30-111` (guest state) | User profile API + preferences storage | BE, DB | **BACKEND BLOCKED** |
| B-08 | Pharmacy contact details (real phone/logo) | `tel:19000` at `order-detail-screen.jsx:192`; no phone in `pharmacies[]` | Partner pharmacy data feed | BE, DB | **BACKEND BLOCKED** |
| B-09 | Pharmacy-confirmation of patient orders | Copy at `checkout-screen.jsx:110`, `medicine-screen.jsx:69-70` | Pharmacy-side order acceptance service | BE | **BACKEND BLOCKED** (no pharmacy UI exists — FE also needed for that UI, see F-03) |

---

## 3. Features where frontend is missing (not backend issues)

These are **FE / FE+BE** items. The absence of a page cannot be fixed by adding an API.

| # | Feature | Codes | Why it is not merely "backend" | Proposed frontend files |
|---|---|---|---|---|
| F-01 | Landing / About / How-it-works | FE | No route exists; supplied HTML is outside repo | `app/landing/page.jsx`, `components/landing/*` |
| F-02 | Pharmacy details page | FE (then BE for live data) | `pharmacies[]` fields exist but no screen/link | `app/(app)/pharmacy/[id]/page.jsx`, `components/pharmacy-screen.jsx` |
| F-03 | Pharmacist interface (17 items) | FE+BE | Zero routes, components, nav entries, models | `app/(pharmacist)/**`, `components/pharmacist-*` |
| F-04 | Warehouse interface (18 items) | FE+BE | Zero routes, components, nav entries, models | `app/(warehouse)/**`, `components/warehouse-*` |
| F-05 | Role selection / dashboard routing / guards | FE+BE | No role field, no guard, no unauthorized page | `lib/auth.jsx`, `app/unauthorized.jsx`, layout guards |
| F-06 | Purchase-order data model (pharmacy↔warehouse) | DB + FE | No `purchaseOrders`, no line-item shape, no status model | extend state layer / new `lib/purchase-store.jsx` |
| F-07 | Warehouse medicine CRUD forms | FE+BE | `medicines[]` is a static export, not writable | `components/warehouse/medicine-forms.jsx` |
| F-08 | Stock / price / discount editing UI | FE+BE | No discount field at all (`lib/data.js:11`) | warehouse detail/edit screens |
| F-09 | Accept / reject / status controls for purchase orders | FE+BE | No decision UI; patient `advanceStatus` is a different flow | `components/warehouse/order-actions.jsx` |
| F-10 | Pharmacist & warehouse notification centers | FE+BE | Only patient notifications exist | role shells |

---

## 4. Data-model work required (DB)

| Entity | Currently | Required fields implied by the vision | Evidence of absence |
|---|---|---|---|
| User / role | none | id, role (`patient|pharmacist|warehouse|admin`), profile, credentials | `components/auth.jsx` has no role field |
| Warehouse | none | id, name, contact, location, terms | `lib/data.js` has only `pharmacies[]` |
| Warehouse offer | none | medicineId, warehouseId, price, stock, discount, lead time | `offers[]` links medicines to **pharmacies** only |
| Purchase order | none | id, pharmacyId, warehouseId, lines, status, timestamps, decision fields | `lib/store.jsx:68-77` initial state has no such key |
| Discount / promotion | none | percent/amount, validity window | no field in `offers[]` |
| Prescription record | none | orderId, file ref, review status, reviewer | only boolean `rxUploaded` on order (`store.jsx:299-300`) |
| Notification record | none | recipient role, event type, read state | derived from patient orders (`store.jsx:237`) |
| Audit / stock history | none | change log for warehouse operations | no such structure in source |

---

## 5. External services

| Service | Needed for | Current state | Code |
|---|---|---|---|
| Google Maps JS API + Geocoding | Map, address pin, delivery-zone check | Optional key; designed fallback | `components/PharmacyMap.jsx:21-35` |
| Push provider (FCM/Web Push) | B-05 | Not installed | `package.json` |
| Payment gateway | **Not an approved requirement** — cash/card on delivery only | No integration, no dependency | `components/checkout-screen.jsx:140-160` |
| Object storage (signed upload) | B-04 | No storage, no base64 persisted | `components/prescription-screen.jsx:83-118` |
| SMS/email provider | B-01 password reset | No email sent (explicit copy) | `components/auth.jsx:185-190` |
| Courier tracking service | **Not an approved requirement** | Copy placeholder only | `components/order-detail-screen.jsx:180-182` |

---

## 6. Requirement clarification needed (CLARIFY)

1. **Pharmacy inventory (PH-15).** The landing page assigns "إدارة مخزون الصيدلية" to the pharmacist (`MAROS-landing-page-image-hero.html:270`) while the brief says "if supported by approved requirements". Is this the pharmacy's own stock, or a read-only view of warehouse availability? Evidence: no inventory model exists either way.
2. **Discount semantics (W-10).** Percentage, fixed amount, tier pricing, or time-limited offers? No field or rule exists.
3. **Accept/reject authority (W-13).** Can a warehouse partially accept an order or change quantities/prices? No business rule documented.
4. **Which landing HTML is canonical.** Three variants exist on disk (see report 16 §1.1).
5. **Administrator role.** The supplied HTML lists "مسؤول النظام" (`line 278`) but the brief describes only three interfaces. Is an admin UI required, or only backend configuration?
6. **Prescription timing.** The brief says "upload prescriptions when required"; the app requests it *after* order creation (`checkout-screen.jsx:138`). Should it be a checkout step instead?
7. **Patient order statuses.** The brief mentions "rejected/cancelled/late" implicitly via "track order status"; the model supports only 5 statuses (`lib/store.jsx:354-364`). Confirm which additional states are approved.
8. **Notifications scope.** Are patient/pharmacist/warehouse notifications real-time, and which events trigger them?

---

## 7. Explicitly NOT backend-blocked (frontend work first)

- All 17 pharmacist pages and all 18 warehouse pages: **FE+BE, but frontend is the first blocker**. Do not mark them BACKEND BLOCKED.
- PT-05 pharmacy details: **FE** first; live data later.
- P-01..P-03 public marketing pages: **FE** only.
- S-01/S-02/S-07 role routing and access states: **FE+BE**; the frontend guard structure must exist before the API.
- F-06/F-07/F-08 models: **DB+FE**; define shapes in the frontend store first, then persist.

---

## 8. Suggested integration sequence (dependency order)

1. Roles + auth model (B-01, F-05) — enables all three role shells.
2. Shared catalog/stock API (B-03, F-06/F-07) — enables pharmacist search and warehouse CRUD.
3. Patient order service (B-02) — replaces `placeOrder` local snapshot.
4. Purchase-order service (F-06, F-09) — separate from patient orders; never merge.
5. Prescription upload (B-04) — after auth/authorization exists.
6. Notifications (B-05) — after order events exist.
7. Maps/geocoding (B-06) — independent, can be parallel.
8. Real partner data (B-08) — depends on pharmacy/warehouse onboarding.

Everything in sections 2–4 is **out of the current design-only scope** and is honestly disclosed in the UI (`components/maros.jsx:89-97`, `components/account-screen.jsx:70-82`). No backend work was performed during this audit.
