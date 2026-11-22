# MAROS Design System — Reference Folder

> **هذا المجلد هو المرجع الأساسي في أي عملية تصميم داخل المشروع.**
> This folder is the single source of truth for design decisions. Any UI built for MAROS must conform to it.

**Version:** 1.0 · **Updated:** 2026-10-19 · **Brand:** MAROS — «Better Access · Better Care» — دليل صيدليات وأدوية (مصر · جنيه مصري · عربي RTL)

---

## Contents

| File | Type | Purpose |
| --- | --- | --- |
| [`DESIGN-SYSTEM.md`](./DESIGN-SYSTEM.md) | Spec | The authoritative written specification: colors (OKLCH), typography, radius, spacing, sizing, layout, motion, component APIs, patterns, Do & Don't, and a copy-paste AI prompt. |
| [`design-system.html`](./design-system.html) | Visual | Self-contained, offline visual reference (swatches, buttons, badges, forms, cards, type scale, motion). Open it in a browser — no build step. |
| [`tokens/design-tokens.json`](./tokens/design-tokens.json) | Machine-readable | DTCG-inspired token file: colors, semantic roles, status pairs, typography, spacing, radius, sizing, breakpoints, z-index, motion, component class strings. For tooling and AI consumption. |
| [`styles/maros-theme.css`](./styles/maros-theme.css) | **Implementation** | Ready-to-use Tailwind CSS v4 theme for this repo (`@theme inline` + base layer + `surface` / `tabular` / `intro-*` utilities). Import it to make the documented classes (`bg-navy`, `text-brand-blue`, `shadow-card`…) actually work. |
| [`styles/design-tokens.css`](./styles/design-tokens.css) | Handoff | Read-only `--maros-*` token extract for designers/handoff. **Not imported anywhere.** |
| [`docs/COMPONENTS.md`](./docs/COMPONENTS.md) | Recipes | Exact Tailwind class strings for every recurring component: shell, buttons, badges, forms, cards, titles, dialogs, icons. |
| [`docs/INTEGRATION.md`](./docs/INTEGRATION.md) | Guide | How to wire the system into this repository (Next.js 16 App Router): CSS import, RTL, fonts, path mapping, verification checklist. |

## Which file do I open?

| Task | Open |
| --- | --- |
| Building or reviewing any UI | `DESIGN-SYSTEM.md` + `docs/COMPONENTS.md` |
| Seeing how it should look | `design-system.html` |
| Writing code that consumes tokens | `styles/maros-theme.css` + `docs/INTEGRATION.md` |
| Feeding tokens to a tool / another AI | `tokens/design-tokens.json` |

## Non-negotiable rules

1. **Colors** exist only as OKLCH tokens exposed through Tailwind classes. No hardcoded hex/rgb, no colors outside the palette.
2. **Navy** is the only primary action color and the color of headings. **Teal** is an accent/indicator — never the main CTA.
3. **Cairo** for Arabic text, **Outfit** (`font-brand`) for Latin brand text. Max weight 700.
4. **Every number** (price, count, quantity) uses `tabular`; money is formatted with `egp()` only.
5. **`dir="rtl"`** with logical properties (`ms-/me-`, `text-start`) — never `ml-/mr-` or `text-left/right`. Latin fragments get `dir="ltr"`.
6. **Radius** derives from `--radius: 10px` → buttons/inputs `rounded-md` (8px), cards `rounded-lg` (10px), dialogs `rounded-xl` (14px).
7. **One shadow only** (`shadow-card`, barely visible). No blur, no gradients-as-decoration.
8. **Fixed heights:** buttons/inputs `h-11`, auth `h-12`, search `h-14`, header/bottom-nav `h-16`, container `max-w-6xl`.
9. **Z-index:** 20 dropdown · 30 header/nav · 50 overlays. Nothing else.
10. **Accessibility:** `aria-label` on every icon-only control, `disabled:opacity-50 disabled:cursor-not-allowed`, honor `prefers-reduced-motion`.

## Repo status note

**Applied and synced (2026-11-22):** the system is wired into every screen — auth routes and the full patient journey.

- `app/maros-theme.css` = copy of `styles/maros-theme.css`, imported from `app/globals.css`.
- `app/layout.js` → `<html lang="ar" dir="rtl">` + Cairo/Outfit (Google Fonts, weights ≤ 700).
- Auth pages: `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/welcome` (`components/auth.jsx`).
- All patient routes (`/`, `/search`, `/medicine/[id]`, `/cart`, `/checkout`, `/orders`, `/orders/[id]`, `/favorites`, `/addresses`, `/addresses/edit`, `/prescription/[id]`, `/account`, `/notifications`) plus designed 404/error pages use this system.

**AA contrast update (2026-11-22):** `--teal`, `--brand-blue`, `--warning` and `--destructive` were darkened to pass WCAG AA (white-on-teal 5.09:1, blue-on-white 5.10:1, warning-on-soft-warning 4.82:1, destructive-on-soft-error 4.77:1). OKLCH is canonical; HEX/RGB values in the token files are computed conversions. A browser minifier may gamut-map slightly differently — trust the OKLCH source and verify computed contrast in the browser when in doubt.
