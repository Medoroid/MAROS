# MAROS — UI/UX Gaps & Landing Page Audit (Report 16)

**Date:** 2026-12-04
**Scope:** Design consistency, navigation, responsive/state coverage, accessibility, interaction quality, and the supplied marketing HTML. This is an audit — no file was modified.

---

## 1. Landing page audit

### 1.1 The supplied file

| Item | Finding |
|---|---|
| Requested file | `MAROS-landing-page-image-hero.html` |
| Location | **Not inside the repository.** Found at `C:\Users\medo\Downloads\MAROS-landing-page-image-hero.html` (195,774 bytes). A copy exists at `D:\مشروع التخرج\MAROS_Landing-e30d1e99.html` (10,034 bytes), and a variant at `C:\Users\medo\Downloads\MAROS-landing-page-refined.html` (100,461 bytes). Which variant is canonical needs product confirmation. |
| Stack | Standalone static HTML: Tailwind **CDN** (`cdn.tailwindcss.com`), GSAP + ScrollTrigger CDN, Google Fonts **Tajawal**, inline CSS, base64-encoded hero image (lines 107+). `dir="rtl"`, `lang="ar"`. |
| Sections | `#home` hero (line 128), stats strip, `#about` "رحلة البحث عن الدواء لا يجب أن تكون معقدة" (186), `#journey` "ثلاثة أطراف، مساران مترابطان" (220) with patient→pharmacy and pharmacy→warehouse paths (230, 244), `#roles` (260) with المريض / الصيدلي / مدير المخزن / مسؤول النظام (266-278), `#roadmap` (285) with 3 phases (289-291), final CTA (302). |
| Nav | عن ماروس / كيف يعمل / المستفيدون / التطوير — all anchor links; CTA "اكتشف المنظومة" also an anchor. No auth links. |
| Brand colors | Navy `#14558d`, blue `#1678bd`, teal `#16a99c`, green `#55ad55`, ink `#15344b`, muted `#647b8d`, pale `#eaf6f8`, mist `#f5fafc` (lines 14-16, 31). |

### 1.2 Does a landing page exist in the project?

**No.** `.next/server/app-paths-manifest.json` has 19 routes; `/` resolves to `app/(app)/page.jsx`, the patient app home (search hero + categories + pharmacy cards). The only public-facing "intro" is `app/welcome/page.jsx` → `components/welcome-splash.jsx`, which is a splash screen, not a marketing page. There is no `/about`, `/how-it-works`, or `/landing` route, and no navigation entry to any of them.

### 1.3 Is the existing landing page complete?

As a **standalone artifact**, yes — it is a complete single-page marketing design with all sections and a footer. As a **project page**, no — it is not integrated, not routable, and not built with the project's toolchain.

### 1.4 Can it be integrated into the current framework?

**Yes, but not by dropping the file in as-is.** Four conversions are required:

1. **Tailwind CDN → Tailwind v4 build.** The CDN script (`<script src="https://cdn.tailwindcss.com">`, line 9) and the runtime `tailwind.config` (lines 10-24) must be replaced by the project's `@theme inline` tokens in `app/maros-theme.css` and Tailwind v4 processing via `next.config.mjs:11-18`.
2. **Fonts.** Tajawal must be added through the root layout (`app/layout.js:12-21`, currently Cairo 400-700 + Outfit 500/700), or the design must be translated to Cairo/Outfit to preserve one typographic system.
3. **GSAP CDN → React lifecycle or CSS.** GSAP + ScrollTrigger (lines 28-29) are not in `package.json`. The reveal animations can be expressed with existing CSS animations or a small `useEffect` in a client component; `prefers-reduced-motion` must be preserved (the HTML already handles it at line 56; the app has an equivalent rule in `app/globals.css`).
4. **Base64 hero image → asset.** The ~120 KB+ inline `data:image/webp;base64` at line 107 should become a file in `public/images/` alongside the existing `logo m.png`, `logo n.png`, `logo c.png`.

Provisionally, integration can live at a new route `app/landing/page.jsx` (or `app/(marketing)/landing/page.jsx`) **outside** `app/(app)/layout.jsx`, with section components under `components/landing/` and a shared `components/landing/sections.jsx`. Replacing `/` would break all 13 patient links and the E2E suite; keeping `/` as the patient home and linking the marketing page from `/welcome` and the auth "تصفح كضيف" link (`components/auth.jsx:95-97`) is the low-risk path.

### 1.5 Reusable existing sections/components

| Supplied HTML section | Reuse potential | Existing project piece |
|---|---|---|
| Brand lockup | High | `components/maros.jsx:27-42` `Logo` + `public/images/logo*.png` |
| Color system | Must be **reconciled**, not reused directly | `app/maros-theme.css` OKLCH tokens; HTML uses hard-coded hex (different palette) |
| Body/layout containers | Medium | `components/maros.jsx:211-213` `Page` (max-w-6xl) vs HTML `max-w-7xl` |
| Buttons | Medium | `components/maros.jsx:49-66` `Btn` (4 variants) vs HTML `.btn-primary`/`.btn-quiet` |
| Auth CTAs | None exist in HTML | Wire to `components/auth.jsx` routes during integration |
| AppShell header/bottom nav | **Do not reuse** | Marketing page should be outside the patient shell |

### 1.6 Content accuracy against actual MAROS scope

**Mostly accurate and unusually honest.** The HTML describes all three service roles plus an administrator (lines 266-278) and both workflows (lines 230, 244). Its roadmap explicitly says the patient interface is a demo prototype (line 289), that backend integration is still required (line 290), and that pharmacy↔warehouse supply is a *planned* path needing backend support (line 291). This matches the repository state exactly. It does **not** claim live payment, live tracking, or completed pharmacist/warehouse interfaces.

Minor inaccuracies / gaps to address during integration:
- The pharmacist card says "إدارة مخزون الصيدلية، استقبال طلبات المرضى" (line 270) — receiving patient orders is **not implemented** and is a different workflow from the purchase-order flow; clarify the wording.
- No Contact/support section; no real login/signup links; all CTAs scroll to `#journey`.
- No mention of the disclosure badge or demo-data nature in the hero (it appears only in the roadmap) — the app's `DemoBadge` convention should be considered.

### 1.7 Responsiveness of the HTML

Evidence in the file: `viewport` meta (line 4), mobile menu `#menuBtn`/`#mobileMenu` with `md:hidden` (lines 117-121), `.desktop-nav` hidden under 767px (line 55), `clamp()` hero typography (line 77), `overflow-x:hidden` (line 34), mobile-specific padding/min-heights (lines 93-98), and `prefers-reduced-motion` handling (line 56). **Design-level responsiveness: good.** Browser verification at 390/768/1440 has **not** been performed — mark **NEEDS VERIFICATION** until the integrated page is added to `tests/responsive.spec.js`.

### 1.8 Landing recommendation

**Recommended:** integrate as a dedicated marketing route at `/landing` (keep `/` as the patient app home), converted to React/Tailwind v4, with the supply-workflow section clearly marked "planned" to stay truthful. Wire its CTAs to `/login`, `/signup`, and `/` (patient app). Add the page to the E2E responsive suite. Do **not** copy the CDN/GSAP/base64 implementation into production, and do not let its hex palette silently coexist with the app's OKLCH tokens — reconcile them in `app/maros-theme.css` and `design system/tokens/design-tokens.json`.

---

## 2. Missing pages vs. missing features

### 2.1 Missing pages (need a route)

- Landing / About / How-it-works (P-01…P-03): only in a standalone HTML file.
- Pharmacy details (PT-05): no route.
- Entire pharmacist route group (PH-01…PH-17).
- Entire warehouse route group (W-01…W-18).
- Unauthorized / access-denied pages (S-02, S-07).

### 2.2 Missing features inside existing pages (no new page needed)

- `/search` — richer empty state was implemented (popular + recent); no further page required.
- `/medicine/[id]` — no-offers state implemented; pharmacy offers are text-only (no link) — feature gap, not page gap.
- `/prescription/[id]` — preview works but no upload/review — backend feature gap.
- `/notifications` — local derived feed, no push/preferences — backend feature gap.
- `/account` — guest state, no editable profile/preferences — backend + feature gap.
- `/orders/[id]` — demo status button; no real status events, no extra statuses — backend gap.
- `PharmacyMap` — markers work only with a key; otherwise fallback — external-service gap.

Do **not** create separate pages for purchase-order review/confirmation, price comparison, stock/pricing/discount management, or account settings — these belong as sections/tabs/modals inside their parent screens (PH-05, PH-08/PH-11, W-07, W-12, PT-17, PH-14, W-16).

---

## 3. Navigation and role consistency

| Gap | Evidence | Impact |
|---|---|---|
| One shell for every product route | `app/(app)/layout.jsx:4-6`; `components/maros.jsx:101-205` | No distinct visual or navigational identity for pharmacist/warehouse roles |
| Patient-only nav array | `components/maros.jsx:72-78` (home, search, cart, orders, account) | No dashboard/medicine-management/purchase-order entries anywhere |
| No role switch / role indicator | Grep for role in `*.jsx` finds only ARIA roles | Users cannot tell which role they are acting as |
| No About/How/Contact links | Header nav at `components/maros.jsx:112-128` | Marketing HTML sections are unreachable from the app |
| Desktop header hides account label below `xl` | `components/maros.jsx:158` (`hidden xl:inline`) | Icon-only user affordance on 768–1279px; link still present |
| Mobile bottom nav has 5 items | `components/maros.jsx:173-200` | No room for role-specific items; role shells will need their own nav model |

Positive: the pharmacy-conflict dialog was hardened with `role="dialog"`, `aria-modal`, Escape and focus trap (`components/maros.jsx:325-420`, E2E at `tests/patient-journey.spec.js:248-262`); `focus-visible` is centralized in `app/globals.css`; contrast values were corrected to ≥4.5:1 (`reports/07` §5). These do **not** need rework.

---

## 4. Design tokens and visual systems

- **Two palettes exist.** App: OKLCH tokens in `app/maros-theme.css` (`--navy`, `--brand-blue`, `--teal`, etc., consumed via `@theme inline`). Supplied HTML: fixed hex values (line 31) that differ from the app's corrected AA values (`reports/07` §5 lists 5.09 / 5.10 / 4.82 / 4.77:1). Integrating the raw HTML would **regress contrast compliance**.
- **Two type systems.** App: Cairo + Outfit (`app/layout.js:18-21`). HTML: Tajawal (`line 27`).
- **Two container widths.** App `max-w-6xl` (`components/maros.jsx:212`); HTML `max-w-7xl` (lines 105, 90).
- Documentation note: root `DESIGN_SYSTEM.md` / `DESIGN_TOKENS.json` were synchronized in `reports/08`; `design system/` is the declared source of truth. Any new role UI must use those tokens, not the marketing hex values.

---

## 5. Responsive, loading, empty and validation states

| Area | Status | Evidence / gap |
|---|---|---|
| Responsive | **Partial verification** | Playwright sweep 390/768/1440 covers 6 pages (`reports/07` §4, `artifacts/screenshots/`); checkout, order detail, favorites, addresses, prescription and notifications were interaction-tested at 1440 + code-reviewed only (`reports/08` §4 note) |
| Loading | **PASS (patient)** | In-screen `ready` skeletons in 10 places; route-level `loading.js` deliberately absent (`reports/04` §5) |
| Empty | **PASS (patient)** | `Empty` component in cart, favorites, orders, notifications, addresses, search, prescription, medicine |
| Validation | **PASS (patient scope)** | Auth validation, address fields, Rx type/size, quantity cap, duplicate-order guard |
| Error | **PASS (patient)** | `not-found.jsx`, `error.jsx`, `global-error.jsx`, plus invalid-id Empty states |
| No states yet | **MISSING** | Pharmacist/warehouse forms, purchase-order reject/accept errors, out-of-stock warehouse edits, permission errors |

---

## 6. Accessibility gaps

| Gap | Severity | Evidence |
|---|---|---|
| No accessible role/permission feedback | High (vision) | No `aria` role model, no unauthorized page; screen readers cannot be told context switching occurred |
| Pharmacist/warehouse forms do not exist | High | No labels, error messages, or keyboard flows for those roles |
| Marketing HTML focus order | Medium | Mobile menu button has `aria-label` (line 117) but there is no focus trap/Escape handling; CTA anchors are not real links to auth |
| Contrast regression risk | Medium | HTML palette differs from app's AA-corrected tokens (§4) |
| Positive, keep as-is | — | `aria-pressed` on payment choices, `role="alert"` on errors, `aria-label` on icon buttons, `tabular` numerals, `prefers-reduced-motion` in both systems |

---

## 7. Interaction quality

- **Inert pharmacy cards**: `components/home-screen.jsx:101-127` renders `<div>` cards with no action despite looking interactive-adjacent (hover styling absent, but users expect detail navigation).
- **Phone link is hard-coded** `tel:19000` (`components/order-detail-screen.jsx:192`) and not tied to a pharmacy record; the `pharmacies[]` model has no phone field (`lib/data.js:10`).
- **Demo status button** is honest but is the only way to see status progression; a real pharmacist/warehouse interface would replace it.
- **Landing CTAs** scroll only; they must be wired during integration.
- No other dead buttons found in the patient app: every onClick/onSubmit in `components/**` maps to a state change or navigation (verified by grep of all `href=`/`onClick=`/`onSubmit=` occurrences).

---

## 8. Duplicate / unnecessary screens

- `/welcome` (`components/welcome-splash.jsx`) and `LoadingIntro` (`components/auth.jsx:22-47`) overlap as branded splash experiences. Keep one if the product wants a single first-run moment; both are harmless but redundant.
- Search results and medicine search are the same route (`/search`) — correct, do not split.
- Order confirmation, tracking and details all live on `/orders/[id]` — correct, do not split.
- Prescription list is deliberately absent: the model stores an `rxUploaded` flag on the order, not a prescription record (`reports/05` §3.1). Do not add a standalone prescription list without a data model.

---

## 9. UX gap priority summary

| Priority | Gap |
|---|---|
| **P0** | No landing page; no pharmacist or warehouse interfaces; no pharmacy-details page; no role navigation/guards |
| **P1** | Marketing HTML not integrated; token/font/contrast divergence; no unauthorized/access-denied states; prescription upload and notifications are demo-only |
| **P2** | Responsive sweep incomplete for 6 pages; pharmacy cards non-clickable; hard-coded phone; landing CTAs unwired; duplicate splash screens |
| **None** | Patient-side contrast, focus-visible, pharmacy dialog, empty/loading/invalid states — already hardened, no action needed |
