# MAROS — Pharmacist Testing Report (Report 21)

**Date:** 2026-12-04
**Environment:** Next.js 16.4.6 · React 19.3.0 · @playwright/test 1.65.1 · Chromium headless · locale `ar-EG` · production server (`npm run start -- -p 3210`).

---

## 1. Results

| Check | Result |
|---|---|
| `npm run lint` | ✅ Clean — 0 errors, 0 warnings |
| `npm run build` | ✅ Compiled successfully — 36 generated pages/routes |
| `npx playwright test` (full suite) | ✅ **37 passed / 0 failed** in ~2.0 min |
| Patient routes and tests | ✅ All 16 existing patient tests still pass |
| Pharmacist journey tests | ✅ 14 passed |
| Pharmacist responsive tests | ✅ 3 passed (390 / 768 / 1440) |

---

## 2. Pharmacist test cases (`tests/pharmacist-journey.spec.js`)

| # | Test | What is proven |
|---|---|---|
| 1 | Unauthorized access | Dashboard route without session renders the access-denied state and login link |
| 2 | Demo login | Credential fill + login redirects to dashboard; derived metrics and demo indicator visible |
| 3 | Forgot password | Demo-only panel shown; no email sent |
| 4 | Medicine search | Arabic name (`بنادول`) and active ingredient (`Paracetamol`) both return results |
| 5 | Filters / empty state | Category filter works; impossible query shows "لا توجد نتائج مطابقة"; clear filters restores results |
| 6 | Medicine details → cart | Offers table renders; adding an available offer puts exactly one line in the purchase cart |
| 7 | Price comparison | Selecting a medicine flags best price and highest quantity; adding an offer works |
| 8 | Invalid quantity / persistence | Oversized quantity is rejected with Arabic validation message; cart survives refresh |
| 9 | Full order flow | Review → notes → confirm → success screen with generated `PO-…` id → orders list → details → status transition (`pending → under_review`) with confirmation |
| 10 | Duplicate submission | Two synchronous clicks create exactly **one** order (12 seeded + 1 = 13) |
| 11 | Order filtering | Status `accepted` gives 2 orders; adding warehouse `w1` gives the empty state |
| 12 | Notifications | Seeded event visible; mark-all-read persists flags in `maros-pharmacist-v1` |
| 13 | Profile editing | Edited pharmacy name survives page reload |
| 14 | Warehouse directory | Directory opens and links to details using the shared offer dataset |

`tests/pharmacist-responsive.spec.js` verifies, at **390×844, 768×1024 and 1440×900**: login → dashboard navigation, mobile drawer toggle, visible demo indicator, and **zero horizontal overflow** across dashboard, search, details, compare, cart, orders, warehouses, profile and notifications.

`tests/responsive.spec.js` (existing patient suite) and `tests/patient-journey.spec.js` were not weakened; one robustness wait was added to the pre-existing duplicate-order test because its raw `page.evaluate` ran before the checkout `ready` gate had hydrated.

---

## 3. Responsive coverage

| Screen | 390 | 768 | 1440 |
|---|:---:|:---:|:---:|
| Login / forgot | ✅ | ✅ | ✅ |
| Dashboard | ✅ | ✅ | ✅ |
| Medicines search | ✅ | ✅ | ✅ |
| Medicine details + offers | ✅ | ✅ | ✅ |
| Compare | ✅ | ✅ | ✅ |
| Purchase cart | ✅ | ✅ | ✅ |
| Cart review | interaction-tested at 1440 | — | ✅ |
| Success screen | interaction-tested at 1440 | — | ✅ |
| Orders list / details | ✅ / interaction at 1440 | ✅ / — | ✅ |
| Warehouses list / details | ✅ / interaction at 1440 | ✅ / — | ✅ |
| Profile | ✅ | ✅ | ✅ |
| Notifications | ✅ | ✅ | ✅ |

Wide tables scroll inside `overflow-x-auto` containers; grid children use `min-w-0` so tables cannot expand the document. Mobile uses a drawer + bottom bar instead of the desktop sidebar.

---

## 4. Known issues / limitations

- Review and success screens were interaction-tested at desktop width; they are not part of the automated 390/768 overflow sweep (their layouts reuse the already-verified grid/table primitives).
- Demo auth is client-side only; no session cookie, no server authorization.
- Status transitions are local simulations with explicit confirmation; no warehouse receives anything.
- `HttpPharmacistService` cart and recent-search methods are unmapped placeholders (documented in report 20); no fake API endpoints exist.
- Seeded edge cases: `m1`, `m14`, `m27` are out of stock and `w8` is inactive — add-to-cart buttons are disabled there by design. Tests use `m2` for cart flows.
- Instant navigation: all pharmacist page segments export `instant = false`; a dev-mode client navigation from the dashboard to `/pharmacist/compare` was checked with console/pageerror hooks and produced zero `instant-unrendered-segment` errors after the fix.
- Medication names are sample labels only; no medical advice or dosage information is presented.
