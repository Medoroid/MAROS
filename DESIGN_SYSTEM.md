# MAROS Design System

> **مرجعية التوثيق (2026-11-22):** المجلد `design system/` هو المصدر المحدَّث للتصميم (الوصف + التوكنز + HTML). هذا الملف سجل تاريخي من القالب المرجعي (مسارات `src/...` القديمة)؛ قيم الألوان فيه **مُزامَنة** مع التطبيق بعد تعديل التباين AA في 2026-11-22. عند أي تعديل، عدّل `design system/` أولًا ثم انسخ القيم إلى `app/maros-theme.css` و`DESIGN_TOKENS.json` وهذا الملف.
>
> Implementation-based design specification for the MAROS delivery-first pharmacy app.
> Every value below was read from the project source. Each value is labeled **verified** (read directly from source), **inferred** (derived/computed from a verified value), or **not_verified**.
> Original template source of truth for colors/typography: `src/styles.css` (Next port: `app/maros-theme.css`). Shared components: `src/components/maros.tsx` (Next port: `components/maros.jsx`), `src/components/auth.tsx` (Next port: `components/auth.jsx`).

---

## 1. Brand identity

| Item | Value | Status | Source |
|---|---|---|---|
| Brand name | MAROS (Latin, uppercase) | verified | `src/components/maros.tsx:19` |
| Tagline | `Better Access · Better Care` | verified | `src/components/maros.tsx:20`, `src/components/auth.tsx:16` |
| Arabic tagline (intro) | `رعاية أقرب ليك` | verified | `src/components/auth.tsx:13` |
| Logo mark | Official asset `public/images/logo c.png` (261×370, transparent PNG): header `h-8` beside the wordmark; splash `h-10` on a white chip | verified | `components/maros.jsx:5-21`, `components/auth.jsx` (LoadingIntro) |
| Logo container (header) | None — the navy square was removed with the SVG stand-in; the mark now sits directly on the surface | verified | `components/maros.jsx` |
| Logo wordmark | Official asset `public/images/logo n.png` (601×137, transparent): header `h-4`; splash `h-8` with `brightness-0 invert` (white on the navy splash) | verified | `components/maros.jsx:15`, `components/auth.jsx` |
| Full lockup | `public/images/logo m.png` (597×500) — mark + wordmark, reserved for vertical/square placements | available, unused | `public/images/` |
| Tagline under wordmark | `text-[9px]`, `tracking-wide`, `text-muted-foreground`, hidden below `sm` | verified | `components/maros.jsx:17` |
| Splash logo container | 96×96 (`size-24`), `rounded-lg`, `border-teal/40`, **`bg-card`** — a white chip is required: the mark's navy ink would vanish on the navy splash; animated with `intro-mark` (rise) | verified | `components/auth.jsx` (LoadingIntro) |
| Stroke-draw animation | Retired with the SVG mark: `intro-path` is still defined in CSS but no longer used | verified | `design system/styles/maros-theme.css` |
| Clear-space / min-size rules | Not defined | not_verified | — |

The inline-SVG "M" stand-in was replaced by the official logo files shipped in `public/images/` (`logo n` = wordmark, `logo c` = mark, `logo m` = full lockup); all three are transparent-background RGBA.

---

## 2. Color system

All colors are defined as **oklch** custom properties in `src/styles.css:45-77` and mapped to Tailwind v4 theme tokens in `@theme inline` (`src/styles.css:7-43`). HEX/RGB values below are **inferred** (mathematically converted from the verified oklch source values); oklch is the verified canonical value.

### Brand & semantic palette

| Token | oklch (verified) | HEX (inferred) | RGB (inferred) | Usage | Source |
|---|---|---|---|---|---|
| `--navy` | `oklch(0.3 0.09 255)` | `#062D59` | 6,45,89 | Primary brand, headings, primary buttons, `--primary` | `src/styles.css:47` |
| `--brand-blue` | `oklch(0.54 0.14 255)` | `#2D6FBE` | 45, 111, 190 | Links, focus rings, info accents, `--ring` | `src/styles.css:48` |
| `--teal` | `oklch(0.54 0.11 178)` | `#00836F` | 0, 131, 111 | Secondary action, cart badge, success-ish accents, map pin icons | `src/styles.css:49` |
| `--soft-blue` | `oklch(0.963 0.012 245)` | `#ECF4FB` | 236,244,251 | Info/tinted surfaces, `--secondary`, auth banner | `src/styles.css:50` |
| `--soft-teal` | `oklch(0.97 0.02 180)` | `#E8FAF5` | 232,250,245 | Positive tinted surfaces, `--accent` | `src/styles.css:51` |
| `--success` | `oklch(0.55 0.13 152)` | `#22864A` | 34,134,74 | "مفتوحة" / confirmed states | `src/styles.css:52` |
| `--warning` | `oklch(0.54 0.12 55)` | `#A3591C` | 163, 89, 28 | Low stock, missing address | `src/styles.css:53` |
| `--soft-warning` | `oklch(0.97 0.03 80)` | `#FFF3DF` | 255,243,223 | Warning badge background | `src/styles.css:54` |
| `--soft-error` | `oklch(0.96 0.02 25)` | `#FFEDEB` | 255,237,235 | Error message background | `src/styles.css:55` |

### UI tokens (`:root`, `src/styles.css:57-75`)

| Token | oklch (verified) | HEX (inferred) | Role |
|---|---|---|---|
| `--background` | `oklch(0.983 0.005 250)` | `#F7FAFD` | App page background |
| `--foreground` | `oklch(0.28 0.05 255)` | `#172A41` | Default body text |
| `--card` / `--popover` | `oklch(1 0 0)` | `#FFFFFF` | Cards, header, bottom nav |
| `--primary` | `var(--navy)` | `#062D59` | Primary action color |
| `--primary-foreground` | `oklch(1 0 0)` | `#FFFFFF` | Text on primary/teal |
| `--secondary` | `var(--soft-blue)` | `#ECF4FB` | Active nav item background |
| `--muted` | `oklch(0.965 0.006 250)` | `#F0F4F7` | Hover backgrounds, dividers |
| `--muted-foreground` | `oklch(0.55 0.04 257)` | `#637389` | Secondary text, placeholders |
| `--accent` | `var(--soft-teal)` | `#E8FAF5` | Accent surface |
| `--accent-foreground` | `oklch(0.42 0.08 180)` | `#005B4F` | Text on accent / "in stock" badge |
| `--destructive` | `oklch(0.54 0.13 25)` | `#AD4B47` | Errors, delete icons, favorite heart (filled) |
| `--border` / `--input` | `oklch(0.93 0.013 255)` | `#E2E8F1` | Borders, inputs |
| `--ring` | `var(--brand-blue)` | `#2D6FBE` | Focus ring |

### Interactive states (verified from components)

- Primary button hover: `bg-navy/90`; teal button hover: `bg-teal/90` (`src/components/maros.tsx:141-142`).
- Nav link hover: `hover:text-navy`; icon buttons hover: `hover:bg-muted` (`src/components/maros.tsx:51,58-59`).
- Input focus: `focus-within:border-brand-blue` + `ring-2 ring-brand-blue/10` (auth fields, `src/components/auth.tsx:53`); `focus:border-brand-blue` (address form, `src/routes/addresses_.edit.tsx:65`).
- Search box focus: `focus-within:border-brand-blue` on a `border-2 border-navy/15` field (`src/routes/index.tsx:36`).
- Disabled: `disabled:opacity-50 disabled:cursor-not-allowed` (`src/components/maros.tsx:146`).
- Selected payment/address: `border-teal bg-soft-teal ring-1 ring-teal` (`src/routes/checkout.tsx:67`, `src/routes/addresses.tsx:27`).

### Hardcoded colors (inconsistencies — see DESIGN_AUDIT.md)

`src/components/PharmacyMap.tsx:107-109` hardcodes `#1e2a4a`, `#6b7280`, `#1d7a4c` inside the Google Maps InfoWindow HTML string (these do not use the token system).

---

## 3. Typography

| Property | Value | Status | Source |
|---|---|---|---|
| Body font | `"Cairo", system-ui, sans-serif` (`--font-sans`) | verified | `src/styles.css:8`, applied at `html` (`:81`) |
| Brand font | `"Outfit", "Cairo", sans-serif` (`--font-brand`) | verified | `src/styles.css:9` |
| Font loading | Google Fonts `<link>` in root head: `Cairo:wght@400;500;600;700` + `Outfit:wght@500;700`, `display=swap` | verified | `src/routes/__root.tsx:64` |
| Font files | Hosted by Google Fonts (no local font files) | verified | — |

### Type scale (Tailwind utilities as used — verified from components)

| Utility | Size / line-height | Used for |
|---|---|---|
| `text-[9px]` | 9 px | Logo tagline |
| `text-[11px]` | 11 px | Bottom-nav labels, badges, auth disclaimer |
| `text-xs` | 12 px / 16 px | Secondary metadata, hints |
| `text-sm` | 14 px / 20 px | Body, buttons, list rows |
| `text-base` | 16 px / 24 px | Section headings, prices |
| `text-lg` | 18 px / 28 px | Logo wordmark, page title (mobile) |
| `text-xl` | 20 px / 28 px | Order status, medicine name |
| `text-2xl` | 24 px / 32 px | Auth titles, page title (desktop) |
| `text-3xl` | 30 px / 36 px | Home hero heading (desktop only) |
| `text-4xl` | 36 px / 40 px | Intro "MAROS" |

### Weights

- Cairo: 400 (regular), 500 (medium), 600 (semibold), 700 (bold) — loaded; utilities used: `font-semibold`, `font-bold` (verified).
- Outfit: 500, 700 — loaded; used `font-bold` for brand wordmarks (verified).

### Letter spacing & numerals

- Logo wordmark: `tracking-[0.12em]` (verified, `maros.tsx:19`); tagline `tracking-wide`.
- Numbers: custom `tabular` utility = `font-variant-numeric: tabular-nums` for all prices/qty (`src/styles.css:95`).
- Arabic-Indic digits come from `Intl.NumberFormat("ar-EG")` via helper `n()`; prices via `egp()` → `١٢٣ ج.م` (`src/lib/data.ts:99-101`).

### Arabic / Latin behavior

- Document is `lang="ar" dir="rtl"` (`src/routes/__root.tsx:75`).
- Latin fragments (brand, emails, medicine INN, phone numbers) are wrapped in `dir="ltr"` spans; mixed values use `dir="auto"` (e.g. `src/routes/medicine.$id.tsx:48`).
- Email inputs force `dir="ltr"` (`src/components/auth.tsx:55`).

---

## 4. Layout and spacing

| Item | Value | Status | Source |
|---|---|---|---|
| Page container | `max-w-6xl` (1152 px), `px-4 py-4` mobile / `px-6 py-8` desktop (`Page`) | verified | `src/components/maros.tsx:93` |
| Narrow containers | `max-w-3xl` (favorites, orders), `max-w-2xl` (addresses, account, notifications), `max-w-xl` (prescription), `max-w-[440px]` (auth form), `max-w-4xl` (order tracking) | verified | route files |
| Desktop header | `h-16` (64 px), `max-w-6xl`, `px-6`, sticky top, `z-30` | verified | `src/components/maros.tsx:46-47` |
| Mobile bottom nav | fixed bottom, `h-16` (64 px) items, 5 columns, `z-30` | verified | `src/components/maros.tsx:69-86` |
| Mobile top bar (home) | `px-4 pt-3` row + address picker row `px-4 py-3` | verified | `src/routes/index.tsx:22-28` |
| Page bottom padding (mobile) | `pb-20` (80 px) to clear bottom nav; `md:pb-0` | verified | `src/components/maros.tsx:45` |
| Card padding | `p-4` (16 px) standard; `p-5` (20 px) for summary/detail cards; `p-3` for compact rows | verified | multiple |
| Grid gaps | `gap-2` (8 px), `gap-3` (12 px), `gap-6` (24 px) | verified | multiple |
| Section spacing (home) | `space-y-8` (32 px) | verified | `src/routes/index.tsx:43` |
| Two-column layouts | `lg:grid-cols-[1.5fr_1fr]` (cart/checkout), `md:grid-cols-[1.3fr_1fr]` (order), `lg:grid-cols-[1fr_1.4fr]` (medicine) | verified | route files |
| Sticky summary aside | `lg:sticky lg:top-24` | verified | `src/routes/cart.tsx:59`, `checkout.tsx:74` |

Spacing follows the default Tailwind 4 px base scale; no custom spacing tokens are defined (verified — `@theme` only re-maps colors/radii/fonts).

---

## 5. Visual styling

| Property | Value | Status | Source |
|---|---|---|---|
| Radius base | `--radius: 0.625rem` (10 px) | verified | `src/styles.css:46` |
| `rounded-md` | 8 px (`--radius-md = radius − 2px`) — buttons, inputs, badges | verified | `src/styles.css:11` |
| `rounded-lg` | 10 px (`--radius-lg = radius`) — cards via `surface`, search fields | verified | `src/styles.css:12` |
| `rounded-xl` | 14 px — dialogs | verified | `src/styles.css:13` |
| `rounded-full` | pills, avatar, timeline dots | verified | components |
| Card (`surface` utility) | white bg, 1 px `--border`, `rounded-lg`, `shadow-card` | verified | `src/styles.css:89-94` |
| Shadow | `--shadow-card: 0 1px 2px oklch(0.3 0.09 255 / 6%)` — the only shadow token | verified | `src/styles.css:76` |
| Border width | 1 px default; `border-2` on search fields and timeline dots; `border-dashed` on upload zone and demo button | verified | components |
| Icon sizes | `size-3.5` (14), `size-4` (16), `size-5` (20), `size-6` (24), `size-7` (28) | verified | components |
| Icon stroke | default lucide 2; bottom nav uses `strokeWidth 2.4` active / `1.8` inactive | verified | `src/components/maros.tsx:77` |
| Button height | `h-11` (44 px) default `Btn`; `h-12` (48 px) auth submit; `h-9` (36 px) compact "أضف" | verified | `maros.tsx:146`, `auth.tsx:98`, `search.tsx:126` |
| Input height | `h-12` auth fields; `h-11` address form; `h-14` home search; `h-12` search page | verified | route files |
| Dialog (cart conflict) | bottom-sheet on mobile (`place-items-end`, `rounded-t-xl`), centered `max-w-md` on desktop, overlay `bg-navy/40`, `z-50` | verified | `src/components/maros.tsx:158-169` |
| Suggestions dropdown | `surface absolute inset-x-0 top-14 z-20 divide-y` | verified | `src/routes/search.tsx:73` |
| Toast | sonner `<Toaster position="top-center" dir="rtl" />` | verified | `src/routes/__root.tsx:96` |

### Motion (verified, `src/styles.css:97-110`)

| Class | Animation |
|---|---|
| `intro-mark` | `intro-rise` 800 ms ease-out |
| `intro-path` | stroke draw 1100 ms (dasharray 110) |
| `intro-progress` | width 0→100 %, 1800 ms ease-in-out |
| `auth-form-enter` | `intro-rise` 450 ms |
| Reduced motion | all intro animations disabled under `prefers-reduced-motion` |

Loading spinners use `animate-spin` with `motion-reduce:animate-none` (`src/components/auth.tsx:98`).

### z-index scale (verified)

`z-20` suggestions dropdown · `z-30` header & bottom nav · `z-50` dialogs & intro overlay.

---

## 6. Accessibility

| Area | Implementation | Status |
|---|---|---|
| Contrast | navy `#062D59` on white ≈ 12.6:1 (inferred, computed); muted-foreground `#637389` on white ≈ 5.0:1 (inferred) | inferred |
| Focus indicators | brand-blue border + `ring-2 ring-brand-blue/10` on auth fields; `focus:border-brand-blue` on address inputs; other interactive elements rely on browser default outline | verified |
| Touch targets | primary buttons 44 px, auth submit 48 px, icon buttons `size-9`/`size-10` (36–40 px), bottom-nav items 64 px tall | verified |
| Labels | `aria-label` on icon-only buttons (notifications, favorites, back, password toggle, qty steppers) | verified |
| Error announcements | `role="alert"` on auth form errors | verified (`auth.tsx:97`) |
| Intro overlay | `role="status"` + `aria-label="جاري تحميل MAROS"` | verified (`auth.tsx:9`) |
| Reduced motion | honored for intro & spinner animations | verified |
| Keyboard navigation | native elements throughout (button/link/input); no custom focus traps; dialog is not focus-trapped | verified |
| RTL | full `dir="rtl"` layout, logical properties (`ms-auto`, `-end-2.5`, `start-[11px]`), `dir="ltr"` islands for Latin data | verified |
| Alt text | auth banner image has Arabic alt; map fallback announces itself in text | verified |

---

## 7. Breakpoints

Tailwind v4 defaults (verified — no custom breakpoint config): `sm` 640 px, `md` 768 px, `lg` 1024 px, `xl` 1280 px. Only `sm`, `md`, `lg` are used. One custom media query: `@media (max-width: 767px)` shrinks the auth banner 240→185 px (`src/styles.css:105`). See `docs/RESPONSIVE_SPECIFICATIONS.md`.
