# MAROS — Component Recipes

> Ready-to-paste Tailwind class strings for every recurring pattern in the system.
> Source values: `DESIGN-SYSTEM.md` §5 · `tokens/design-tokens.json` → `component`.
> These are the **exact** class sets used in the reference implementation — copy them, don't improvise.

All recipes assume `cn()` (clsx + tailwind-merge) for class merging and the theme from `styles/maros-theme.css`.

---

## 1. Page shell

| Piece | Classes |
| --- | --- |
| Page container | `mx-auto w-full max-w-6xl px-4 py-4 md:px-6 md:py-8` |
| Page container (mobile bottom nav clearance) | above + `pb-20 md:pb-0` |
| Desktop header | `sticky top-0 z-30 hidden border-b bg-card md:block` — inner: `mx-auto flex h-16 max-w-6xl items-center gap-6 px-6` |
| Mobile bottom nav | `fixed inset-x-0 bottom-0 z-30 border-t bg-card md:hidden` — items: `flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold` |
| Active nav item | `text-navy` + indicator `absolute top-0 h-0.5 w-8 rounded-full bg-teal` |
| Idle nav item | `text-muted-foreground` |
| Suggestions dropdown | `surface absolute inset-x-0 top-14 z-20 divide-y` |

**Z-index budget:** dropdown `20` · header & bottom nav `30` · dialogs/overlays `50`. Nothing else.

---

## 2. Buttons

Base (every `Btn`):

```
inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-bold transition-colors
disabled:cursor-not-allowed disabled:opacity-50
```

| Variant | Classes |
| --- | --- |
| `primary` (default) | `bg-navy text-primary-foreground hover:bg-navy/90` |
| `teal` | `bg-teal text-primary-foreground hover:bg-teal/90` |
| `outline` | `border bg-card text-navy hover:bg-muted` |
| `ghost` | `text-navy hover:bg-muted` |

Sizes: `h-11` default · `h-12` auth submit (add `px-6`) · `h-9` compact «أضف» (add `px-3 text-xs`).

Icon button: `grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-muted transition-colors` — **always** with `aria-label`.

Count badge inside a button: `inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-teal px-1 text-[10px] font-semibold text-primary-foreground tabular`.

---

## 3. Badges (fixed color pairs — never split)

| State | Classes | Label |
| --- | --- | --- |
| In stock | `inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold bg-soft-teal text-accent-foreground` | متوفر |
| Low stock | `… bg-soft-warning text-warning` | كمية محدودة |
| Out of stock | `… bg-muted text-muted-foreground` | غير متوفر حاليًا |
| Prescription | `… border border-brand-blue/30 bg-soft-blue text-brand-blue` | يحتاج روشتة |

---

## 4. Forms

| Piece | Classes |
| --- | --- |
| Field wrapper | `flex flex-col gap-1.5` |
| Label | `text-[13px] font-semibold text-navy` |
| Input | `h-11 w-full rounded-md border bg-background px-3 text-sm outline-none transition-colors focus:border-brand-blue` |
| Input (auth) | `flex h-12 items-center gap-3 rounded-md border bg-background px-3 focus-within:border-brand-blue focus-within:ring-2 focus-within:ring-brand-blue/10` |
| Search (home) | `h-14 w-full rounded-lg border-2 border-navy/15 bg-card px-4 text-base focus-within:border-brand-blue` |
| Textarea | `min-h-24 w-full rounded-md border bg-background p-3 text-sm outline-none focus:border-brand-blue` |

Rules: Latin-only values (email, phone) → `dir="ltr"` on the input. Placeholder color = `text-muted-foreground`. Never invent an input height outside `h-11 / h-12 / h-14`.

---

## 5. Cards & content

| Piece | Classes |
| --- | --- |
| Card | `surface p-4` (large/detail: `surface p-5`) |
| Medicine thumb | `grid size-14 shrink-0 place-items-center rounded-md border bg-soft-blue font-brand text-xs font-bold text-navy` + `dir="ltr"` |
| Product row | `surface flex gap-3.5 p-4` → thumb + `min-w-0 flex-1` + price block `text-end` |
| Empty state | `surface mx-auto max-w-md px-6 py-10 text-center` — title `text-base font-bold text-navy`, body `mt-2 text-[13px] leading-relaxed text-muted-foreground` |
| Summary (`<dl>`) | rows `flex justify-between text-sm`, `<dt>` `text-muted-foreground`, total row `border-t border-border pt-2 text-base font-bold text-navy` |
| Sticky aside | `lg:sticky lg:top-24` |

Every price/count uses the `tabular` utility; currency comes from `egp()` only.

---

## 6. Titles & navigation controls

| Piece | Classes |
| --- | --- |
| Page title | `flex items-center gap-2` — `h1`: `text-lg font-bold text-navy md:text-2xl` |
| Back button (RTL) | `grid size-9 shrink-0 place-items-center rounded-md border bg-card text-foreground hover:bg-muted` + `ChevronRight` icon + `aria-label="رجوع"` |
| Nav pill | `rounded-md px-3 py-2 text-sm font-semibold transition-colors` — active `bg-secondary text-navy`, idle `text-muted-foreground hover:text-navy` |
| Address picker | `flex items-center gap-2` + teal `MapPin` + two lines: label `text-[11px] text-muted-foreground` / value `text-sm font-semibold text-navy truncate` |

---

## 7. Dialogs & feedback

| Piece | Classes |
| --- | --- |
| Overlay | `fixed inset-0 z-50 bg-navy/40` |
| Sheet container (mobile) | `fixed inset-0 z-50 grid place-items-end` — panel `rounded-t-xl bg-card p-5` |
| Dialog container (desktop) | `fixed inset-0 z-50 grid place-items-center` — panel `w-full max-w-md rounded-xl bg-card p-5` |
| Selected option (payment/address) | `border-teal bg-soft-teal ring-1 ring-teal` |
| Error banner | `bg-soft-error text-destructive` + `role="alert"` |
| Success toast | `toast.success(...)` (sonner) — Toaster is `position="top-center" dir="rtl"` |

---

## 8. Icons & type

- Icons: `lucide-react`, default `size-5` with `strokeWidth={1.8}`; active/nav `strokeWidth={2.4}`. Sizes used: `size-3.5 · size-4 · size-5 · size-6 · size-7`.
- Latin fragments inside Arabic text → `<span dir="ltr" className="inline-flex items-center">…</span>`; ambiguous values → `dir="auto"`.
- Never use `ml-/mr-/pl-/pr-/text-left/text-right` — always `ms-/me-/ps-/pe-/text-start/text-end`.
- Font weights max out at 700. Body `text-sm leading-relaxed`.
