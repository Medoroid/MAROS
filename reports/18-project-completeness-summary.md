# MAROS — Project Completeness Summary (Report 18)

**Date:** 2026-12-04
**Audit type:** AUDIT ONLY — no application code, routes, dependencies, database or pages were changed. The only files created are reports 13–18.
**Companion reports:** [13] inventory · [14] page matrix · [15] flows · [16] UI/UX + landing · [17] backend dependencies.

---

## 1. Executive verdict

**MAROS currently contains a complete, tested patient-facing prototype and nothing of the pharmacist or warehouse interfaces.** Against the complete three-role vision, the repository covers **16 of 69 required items completely (23%)**, 11 partially (16%), and **42 are missing (61%)**. The patient purchase flow is logically complete and E2E-verified as a **design-only** prototype; the pharmacy↔warehouse supply workflow has **zero** implementation.

The supplied landing page HTML accurately describes the full vision and honestly marks the supply path as "planned" — but it lives outside the repository and is not integrated.

---

## 2. Numbers

| Metric | Count |
|---|---:|
| **Total required pages / screens / system items** | **69** |
| Existing in some form | 27 |
| **Complete (PASS)** | **16** |
| **Partial (PARTIAL)** | **11** |
| **Missing (MISSING)** | **42** |
| **Needs verification (NEEDS VERIFICATION)** | **0** at page level (responsive coverage gaps tracked in report 16) |
| Backend-blocked features (feature-level, not pages) | 9 |
| Explicitly NOT REQUIRED / out of approved scope | 1 page (contact) + online payment + live courier GPS + alternative medicines |
| Implemented routes (compiled manifest) | 19 |
| API routes | 0 |
| E2E tests (patient only) | 20 passing |

### Breakdown by role

| Role | Required | Complete | Partial | Missing | Needs verification |
|---|---:|---:|---:|---:|---:|
| Public | 7 | 0 | 4 | 3 | 0 |
| Patient | 18 | 12 | 5 | 1 | 0 |
| Pharmacist | 17 | 0 | 0 | 17 | 0 |
| Warehouse | 18 | 0 | 0 | 18 | 0 |
| Shared / system | 9 | 4 | 2 | 3 | 0 |
| **Total** | **69** | **16** | **11** | **42** | **0** |

---

## 3. What is actually complete

- **Patient purchase flow:** `/` → `/search` → `/medicine/[id]` → `/cart` → `/checkout` → `/orders/[id]` with price snapshot, MAX_QTY=3, single-pharmacy rule, duplicate-submit guard, favorites, addresses, prescription preview, notifications and smart reorder. Evidence: `components/*-screen.jsx`, `lib/store.jsx`, `tests/patient-journey.spec.js` (20/20).
- **System pages:** designed `not-found.jsx`, `error.jsx`, `global-error.jsx`; in-screen loading skeletons; empty/invalid states.
- **Design system:** OKLCH tokens, Cairo/Outfit, RTL, AA-corrected contrast, centralized `focus-visible`, accessible pharmacy-conflict dialog (`reports/07` §5, `reports/08` §3).
- **Demo data:** 30 medicines, 10 pharmacies, 263 offers, 6 orders, 4 addresses, 4 favorites with deterministic edge cases (single-pharmacy, all-out, no-offers).

None of this is production functionality: no backend, no auth, no real stock, no real payments, no uploads (`components/account-screen.jsx:70-82` discloses this).

---

## 4. Critical user-flow gaps

| # | Gap | Impact | Evidence |
|---|---|---|---|
| C-01 | No pharmacist interface (0/11 steps) | Pharmacy→warehouse workflow cannot start | no `app/(pharmacist)/**`, no `/pharmacist*` href |
| C-02 | No warehouse interface (0/8–11 steps) | Incoming orders cannot be reviewed/accepted/status-updated | no `app/(warehouse)/**`, no purchase-order model |
| C-03 | No role model, session or dashboard routing | Three roles cannot coexist safely | `components/auth.jsx:210-237`, `components/providers.jsx:7-13` |
| C-04 | No pharmacy details page | "View pharmacy details and location" unmet; no link from 4 screens that show pharmacy data | `home-screen.jsx:100-127`, `medicine-screen.jsx:93-124` |
| C-05 | No landing page in the app | Public introduction/About/How-it-works unreachable | manifest has only patient/auth routes |

---

## 5. Backend-blocked features (frontend exists)

Real auth/session (B-01); patient order persistence and live status (B-02); live stock/prices (B-03); secure prescription upload and pharmacist review (B-04); push notifications (B-05); Google Maps/geocoding/delivery zone (B-06); real profile/settings (B-07); real pharmacy contact data (B-08); pharmacy confirmation of orders (B-09). Full detail and classification in `reports/17` §2.

**Do not relabel missing pharmacist/warehouse pages as backend-blocked** — their frontend does not exist at all.

---

## 6. Recommended implementation order

### Phase 1 — Missing frontend pages (FE first, no backend required for the screens themselves)

1. **Landing/marketing page** — `app/landing/page.jsx` + `components/landing/*`; convert supplied HTML from Tailwind CDN/GSAP/base64 to Tailwind v4 + existing tokens; link from `app/welcome/page.jsx` and `components/auth.jsx:95-97`. Necessary because P-01…P-03 are entirely absent.
2. **Pharmacy details** — `app/(app)/pharmacy/[id]/page.jsx` + `components/pharmacy-screen.jsx`; link from `components/home-screen.jsx:101-127`, `components/medicine-screen.jsx:93-124`, `components/checkout-screen.jsx:105-110`, `components/order-detail-screen.jsx:186-195`. Necessary to close the only broken patient transition.
3. **Role foundation** — `lib/auth.jsx` (role state), guards in `app/(app)/layout.jsx`, `app/unauthorized.jsx`, "access denied" component. Necessary before role dashboards, otherwise flows collide.
4. **Pharmacist route group** — `app/(pharmacist)/page.jsx`, `/search`, `/medicine/[id]`, `/warehouse/[id]`, `/purchase/cart`, `/purchase-orders/[id]`, `/account`; components under `components/pharmacist/`; mirror `components/maros.jsx` shell patterns with role-specific nav. Necessary because PH-01…PH-17 are all missing.
5. **Warehouse route group** — `app/(warehouse)/page.jsx`, `/medicines`, `/medicines/[id]`, `/medicines/new`, `/medicines/[id]/edit`, `/inventory`, `/orders`, `/orders/[id]`, `/account`; components under `components/warehouse/`. Necessary because W-01…W-18 are all missing.
6. **Purchase-order model (frontend shape)** — extend `lib/store.jsx` or add `lib/purchase-store.jsx` with `purchaseOrders[]`, lines, statuses, discount fields. Necessary to make the two flows independent and to avoid reusing patient `orders[]`.

### Phase 2 — Incomplete frontend functionality (existing pages)

1. Wire pharmacy cards and marketing CTAs to real routes (`components/home-screen.jsx`, `components/landing/*`).
2. Add warehouse-offer comparison, price/discount/stock sections and accept/reject controls as **sections/modals** inside PH-05, W-07 and W-12 — do not create unnecessary pages (report 16 §2).
3. Complete account/settings sections for all three roles using existing `components/maros.jsx` primitives (`Page`, `Btn`, `Empty`, `Summary`).
4. Replace the patient demo status button (`components/order-detail-screen.jsx:172-179`) with real status display when the API exists; keep it honest until then.
5. Add loading/empty/error states to every new role screen, matching the patient `ready`-gate pattern.
6. Reconcile marketing hex palette and Tajawal font with `app/maros-theme.css` and `design system/tokens/design-tokens.json` to avoid AA regression.

### Phase 3 — Backend integration

Auth + role/session (B-01) → shared catalog/stock API (B-03) → patient orders (B-02) → purchase-order service (F-06/F-09) → prescription signed upload (B-04) → push (B-05) → maps/geocoding (B-06) → real partner data (B-08). No API directory exists today; create `app/api/**` handlers only when this phase starts.

### Phase 4 — Testing and QA

1. Extend `tests/` with `pharmacist-journey.spec.js` and `warehouse-journey.spec.js` covering the flows in `reports/15` §2–3.
2. Extend `tests/responsive.spec.js` to all routes at 390/768/1440 (currently 6 pages; `reports/08` §4 note).
3. Add route-level tests for landing, pharmacy details, unauthorized/access-denied states and each role guard.
4. Re-run `npm run lint`, `npm run build`, `npm run test:e2e`; add visual baselines for the new role screens and the integrated landing page.
5. Re-audit this matrix after implementation — statuses must be re-verified against source, not assumed from this report.

---

## 7. Scope boundaries respected

- No payment gateway, live courier GPS or alternative-medicine suggestions were counted as required: none is an approved requirement in the existing documentation (`reports/01` §3, `reports/05` §3.5).
- Contact/support page marked **NOT REQUIRED** pending confirmation (no doc evidence).
- Pharmacy inventory (PH-15), discount semantics, accept/reject authority, canonical landing variant and administrator role marked **CLARIFY** in `reports/17` §6.
- Patient order flow and pharmacy purchase-order flow kept separate; patient `orders[]` was **not** reused for warehouse features.

---

## 8. Final statement

The repository is a **well-executed patient-interface prototype**, not the complete MAROS system. Closing the 42 missing items — led by the pharmacist and warehouse interfaces — plus the 9 backend-blocked features is required before the three-role vision is delivered. The supplied landing page is a strong visual reference for that vision and should be integrated as a separate marketing route after conversion to the project's toolchain.
