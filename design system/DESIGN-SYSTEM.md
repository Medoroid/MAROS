# MAROS Design System

> **Brand:** MAROS — «Better Access · Better Care» — دليل الصيدليات والأدوية (Egypt, EGP)
> **Canonical source of truth:** `src/styles.css` (tokens) + `src/styles/design-tokens.css` (handoff extract)
> **Purpose of this file:** single portable reference for humans and AI agents. Any UI built for this project MUST follow these rules.
>
> **⚠️ Path note (this repository):** paths below (`src/*`) belong to the original TanStack reference app. In **this** repo (Next.js 16, `app/` router) they map as follows — see [`docs/INTEGRATION.md`](./docs/INTEGRATION.md):
> `src/styles.css` → `styles/maros-theme.css` (imported from `app/globals.css`) · `src/components/maros.tsx` → recipes in [`docs/COMPONENTS.md`](./docs/COMPONENTS.md) · `src/routes/*` → `app/*/page.js` · `src/routes/__root.tsx` → `app/layout.js` · `src/lib/data.ts` (`n()`, `egp()`) → `lib/format.js` (to be created).

---

## 1. Stack & Foundations

| Concern | Choice |
| --- | --- |
| Framework | React 19 + TanStack Start / TanStack Router |
| Styling | Tailwind CSS v4 (`@theme inline`, CSS variables, OKLCH colors) |
| Component primitives | shadcn-style `src/components/ui/*` (Radix UI + CVA) |
| Product components | `src/components/maros.tsx` (shared) + `src/components/auth.tsx` (auth flow) |
| Icons | `lucide-react` (default `size-5`, stroke 1.8; active 2.4) |
| Toasts | `sonner` |
| Utilities | `cn()` from `src/lib/utils.ts` (clsx + tailwind-merge) — always merge classes with it |
| Direction | **Arabic RTL** (`dir="rtl"`); Latin fragments (brand, drug names) use `dir="ltr"` inline |
| Currency | `egp()` helper from `src/lib/data.ts` — never format money manually |

---

## 2. Color System (OKLCH)

### 2.1 Brand palette

| Token | CSS var | Tailwind class | Value | Use |
| --- | --- | --- | --- | --- |
| Navy | `--navy` | `bg-navy` `text-navy` | `oklch(0.3 0.09 255)` | Primary brand, headings, primary buttons |
| Brand Blue | `--brand-blue` | `text-brand-blue` | `oklch(0.54 0.14 255)` | Focus ring, links, «روشتة» accents |
| Teal | `--teal` | `bg-teal` `text-teal` | `oklch(0.54 0.11 178)` | Secondary accent, badges, logo mark, active indicators |
| Soft Blue | `--soft-blue` | `bg-soft-blue` | `oklch(0.963 0.012 245)` | Tinted fills, thumbnails |
| Soft Teal | `--soft-teal` | `bg-soft-teal` | `oklch(0.97 0.02 180)` | «متوفر» badge, accent surfaces |
| Success | `--success` | `text-success` | `oklch(0.55 0.13 152)` | Positive states |
| Warning | `--warning` | `text-warning` | `oklch(0.54 0.12 55)` | «كمية محدودة», alerts |
| Soft Warning | `--soft-warning` | `bg-soft-warning` | `oklch(0.97 0.03 80)` | Warning badge fills |
| Soft Error | `--soft-error` | `bg-soft-error` | `oklch(0.96 0.02 25)` | Error banner fills |

### 2.2 Semantic tokens (map to shadcn roles)

| Role | Value | Tailwind class | Notes |
| --- | --- | --- | --- |
| background | `oklch(0.983 0.005 250)` | `bg-background` | Very light blue-grey page bg |
| foreground | `oklch(0.28 0.05 255)` | `text-foreground` | Body text |
| card / popover | `oklch(1 0 0)` | `bg-card` | White surfaces |
| primary | `= --navy` | `bg-primary` | |
| primary-foreground | `oklch(1 0 0)` | `text-primary-foreground` | White text on navy/teal |
| secondary | `= --soft-blue` | `bg-secondary` | Active nav pill fill |
| secondary-foreground | `= --navy` | `text-secondary-foreground` | |
| muted | `oklch(0.965 0.006 250)` | `bg-muted` | Hover fills, disabled |
| muted-foreground | `oklch(0.55 0.04 257)` | `text-muted-foreground` | Secondary text, labels |
| accent | `= --soft-teal` | `bg-accent` | |
| accent-foreground | `oklch(0.42 0.08 180)` | `text-accent-foreground` | |
| destructive | `oklch(0.54 0.13 25)` | `bg-destructive` | Red, white text |
| border / input | `oklch(0.93 0.013 255)` | `border` `border-input` | Default border is set globally on `*` |
| ring | `= --brand-blue` | `ring-ring` | Focus: `focus-visible:ring-1 ring-ring` |

**Rules**
- Navy is the *only* primary action color. Teal is an accent, never the main CTA.
- Headings are `text-navy`; supporting text `text-muted-foreground`; never pure black.
- Status color pairs (use together, never split):
  - متوفر → `bg-soft-teal text-accent-foreground`
  - كمية محدودة → `bg-soft-warning text-warning`
  - غير متوفر → `bg-muted text-muted-foreground`
  - يحتاج روشتة → `border border-brand-blue/30 bg-soft-blue text-brand-blue`

---

## 3. Typography

| Token | Font | Loaded weights | Use |
| --- | --- | --- | --- |
| `--font-sans` | **Cairo** (default body) | 400 / 500 / 600 / 700 | All Arabic UI text |
| `--font-brand` | **Outfit** (`font-brand`) | 500 / 700 | Latin brand text, initials, tagline |

Scale as used in the app:

| Element | Classes |
| --- | --- |
| Page title (`PageTitle`) | `text-lg font-bold text-navy md:text-2xl` |
| Card / section heading | `text-base font-bold text-navy` |
| Body | `text-sm leading-relaxed` |
| Nav / labels | `text-sm font-semibold`, `text-[11px] font-semibold` |
| Badges / counters | `text-[11px] font-semibold` (tabular numerals via `tabular` utility) |
| Brand wordmark | `font-brand text-lg font-bold tracking-[0.12em] text-navy` |

- Numbers (prices, counts, quantities) always use the `tabular` utility (`font-variant-numeric: tabular-nums`).
- Max weight is 700 — no 800/900.

---

## 4. Shape, Spacing, Depth, Motion

### Radius (base `--radius: 0.625rem` = 10px)

| Token | px | Tailwind |
| --- | --- | --- |
| sm | 6px | `rounded-sm` |
| md | 8px | `rounded-md` — **default for buttons, inputs, nav pills, thumbs** |
| lg | 10px | `rounded-lg` |
| xl | 14px | `rounded-xl` — sheets/dialogs |
| 2xl | 18px | `rounded-2xl` |
| Full | — | `rounded-full` — count badges only |

### Spacing (Tailwind 4px scale)
Frequent values: `gap-2` (8px), `gap-4/6` (16/24px), `px-4 md:px-6`, `py-4 md:py-8`, `p-5` (dialogs).

### Depth
- Default card = `surface` utility: `bg-card + border + rounded-lg + shadow-card` (`0 1px 2px oklch(0.3 0.09 255 / 6%)`). Cards are nearly flat — no heavy shadows.
- Backdrop overlays: `bg-navy/40`.

### Sizing constants
| Element | Height |
| --- | --- |
| Header / bottom-nav item | `h-16` (4rem) |
| Button `Btn`, inputs | `h-11` (2.75rem) |
| Auth inputs / large buttons | `h-12` (3rem) |
| Search bar | `h-14` (3.5rem) |
| Icon buttons | `size-9` / `size-10` |

### Layout
- Container: `mx-auto max-w-6xl px-4 py-4 md:px-6 md:py-8` (component `<Page>`); header inner: `max-w-6xl px-6`.
- Auth pages: centered column `max-w-[440px]`, banner `h-[240px] md:h-[185px]` … (mobile 185px).
- Breakpoints (Tailwind defaults): sm 640 / md 768 (desktop switch) / lg 1024 / xl 1280.
- Z-index: dropdown 20 · sticky header & bottom nav 30 · overlays/dialogs 50.

### Motion (with `prefers-reduced-motion` opt-out)
| Class | Duration/Easing | Use |
| --- | --- | --- |
| `intro-mark` | 800ms ease-out | Splash logo rise |
| `intro-path` | 1100ms ease-out | Logo stroke draw |
| `intro-progress` | 1800ms ease-in-out | Splash progress bar |
| `auth-form-enter` | 450ms ease-out | Auth form entrance |
Default in-app transitions: `transition-colors` only.

---

## 5. Components

### 5.1 Product components — `src/components/maros.tsx`

| Component | API | Notes |
| --- | --- | --- |
| `Logo` | `{ className? }` | Official assets from `public/images`: mark `logo c.png` (`h-8`, `alt=""`) + wordmark `logo n.png` (`h-4`, `dir="ltr"`); tagline kept as text. The navy square container is gone. |
| `AppShell` | `{ children }` | Sticky desktop header (`h-16`, `z-30`, `border-b bg-card`) + fixed mobile bottom nav (5 tabs, active: navy + teal top indicator `h-0.5 w-8`); bypasses shell for auth routes |
| `Page` | `{ children, className? }` | Page container (see Layout) |
| `PageTitle` | `{ title, back?, action? }` | Back button uses `ChevronRight` (RTL), size-9 bordered |
| `AddressPicker` | `{ compact? }` | Teal `MapPin`, two-line label, chevron |
| `StockBadge` | `{ stock: "in" \| "low" \| "out" }` | See color pairs §2.1 |
| `RxBadge` | `{}` | «يحتاج روشتة» |
| `Btn` | `{ variant: "primary" \| "teal" \| "outline" \| "ghost", ...buttonProps }` | `h-11 rounded-md px-4 text-sm font-bold gap-2 transition-colors disabled:opacity-50`; primary = navy |
| `MedicineThumb` | `{ id, className? }` | `size-14 rounded-md border bg-soft-blue font-brand` initials, `dir="ltr"` |
| `Empty` | `{ title, body, action? }` | Centered `surface` empty state |
| `Summary` | `{ subtotal, fee, total }` | `dl` price breakdown, totals bold navy, `tabular` numbers |
| `useAddToCart()` | → `{ addOffer(offerId), dialog }` | Single-pharmacy cart rule; renders custom bottom-sheet dialog on conflict |

### 5.2 Primitives — `src/components/ui/*` (shadcn-style)
Button, Badge, Card, Input, Textarea, Label, Select, Checkbox, Switch, Slider, Dialog, AlertDialog, Sheet, Drawer, Popover, Dropdown Menu, Tabs, Accordion, Table, Skeleton, Sonner toaster, etc. Use these for anything not covered above; restyle only via tokens, never hard-coded hex.

`Button` (shadcn) variants: `default | destructive | outline | secondary | ghost | link`, sizes `sm | default | lg | icon`, focus `ring-1 ring-ring`. Prefer the product `Btn` for app CTAs to keep the `h-11`/bold look.

---

## 6. Patterns & Conventions

- **RTL:** layout must use logical classes — `ms-/me-`, `start-/end-`, `text-start`, `-end-2.5` for badge offsets. Never `ml-/mr-` or `text-left/right`.
- **Latin-in-Arabic:** wrap brand names, drug names, codes in `dir="ltr"` spans; keep `inline-flex` alignment.
- **Cards:** use the `surface` utility — do not re-compose bg/border/shadow by hand.
- **Interactive text:** nav pills = `rounded-md px-3 py-2 text-sm font-semibold`, active `bg-secondary text-navy`, idle `text-muted-foreground hover:text-navy`; icon buttons `grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-muted`.
- **Feedback:** success toasts via `toast.success(...)` (sonner), often with an action button. Confirmations that change cart state use a custom overlay dialog (`fixed inset-0 z-50 bg-navy/40`).
- **Accessibility:** every icon-only control needs `aria-label`; respect `disabled:opacity-50 disabled:cursor-not-allowed`; support `prefers-reduced-motion`.
- **Data:** state (cart/addresses/orders/favorites) in `src/lib/store.tsx` (localStorage); catalog mock in `src/lib/data.ts`. UI prototypes should consume these, not invent data shapes.

## 7. Do & Don't

✅ Navy for primary CTAs and headings · Teal for accents/indicators · flat cards with 1px borders · OKLCH tokens via Tailwind classes · `tabular` for all numerals · RTL logical properties.
❌ New colors outside the palette · heavy shadows/blur · pure black text · hardcoded px heights that break `h-11`/`h-12` rhythm · left/right directional classes · marketing-style oversized type.

---

## 8. AI Prompt Snippet (paste into any AI tool)

```text
You are building UI for MAROS, an Arabic RTL pharmacy marketplace (Egypt, EGP).
Stack: React 19 + TanStack Router + Tailwind CSS v4 + shadcn-style ui components, lucide-react icons, sonner toasts.
Follow these design tokens exactly:
- Colors (OKLCH): navy oklch(0.3 0.09 255) = primary CTA + headings; brand-blue oklch(0.54 0.14 255) = ring/links;
  teal oklch(0.54 0.11 178) = accent; soft-blue oklch(0.963 0.012 245) and soft-teal oklch(0.97 0.02 180) = tinted fills;
  success oklch(0.55 0.13 152), warning oklch(0.54 0.12 55) with soft-warning oklch(0.97 0.03 80), soft-error oklch(0.96 0.02 25);
  background oklch(0.983 0.005 250), card #fff, muted oklch(0.965 0.006 250), muted-foreground oklch(0.55 0.04 257),
  border oklch(0.93 0.013 255), destructive oklch(0.54 0.13 25).
- Fonts: Cairo (body, weights 400-700, max 700), Outfit for Latin brand text (font-brand).
- Radius base 10px; buttons/inputs use rounded-md (8px); dialogs rounded-xl (14px). Cards: flat, 1px border, shadow 0 1px 2px navy/6% (use "surface" utility).
- Heights: buttons/inputs h-11, auth h-12, search h-14, header/bottom-nav h-16, container max-w-6xl.
- Layout: dir="rtl" with logical classes (ms/me, text-start); numbers with "tabular"; currency via egp(); merge classes with cn().
- Shared components from "@/components/maros": Page, PageTitle, Btn (variant primary|teal|outline|ghost), StockBadge, RxBadge, Empty, Summary, MedicineThumb.
- Status colors: in-stock bg-soft-teal text-accent-foreground; low bg-soft-warning text-warning; out bg-muted text-muted-foreground;
  prescription bg-soft-blue text-brand-blue border-brand-blue/30.
- Motion: transition-colors only; splash animations 800-1800ms ease-out; respect prefers-reduced-motion.
- Copy is Egyptian Arabic; icon-only buttons need aria-label. Do not introduce new colors, shadows, or font weights.
```
