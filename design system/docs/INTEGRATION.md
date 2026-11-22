# MAROS — Integrating the Design System into this repository

> This repo is **Next.js 16 (App Router) + React 19 + Tailwind CSS v4**.
> The design system was authored against a TanStack reference app (`src/styles.css`). This guide maps it 1:1 onto `app/`.

---

## 0. Path mapping (read this first)

| Design system reference | In this repository |
| --- | --- |
| `src/styles.css` (canonical tokens) | `app/maros-theme.css` (copy of `design system/styles/maros-theme.css`) |
| `src/styles/design-tokens.css` (handoff extract) | `design system/styles/design-tokens.css` — documentation only, **not imported** |
| `src/components/maros.tsx` (`Page`, `Btn`, `StockBadge` …) | Not present yet — recipes in `docs/COMPONENTS.md` |
| `src/components/ui/*` (shadcn/Radix) | Not installed — add only if a primitive is needed |
| `src/lib/data.ts` (`n()`, `egp()`) | Not present — create a `lib/format.js` equivalent |
| `src/routes/*` | `app/*/page.js` |
| `src/routes/__root.tsx` | `app/layout.js` |

> ⚠️ The design system has **no dark theme**. The Next.js starter's `@media (prefers-color-scheme: dark)` block in `app/globals.css` must be removed, otherwise colors flip at night.

---

## 1. CSS — one import

`app/maros-theme.css` ← copy `design system/styles/maros-theme.css`.

`app/globals.css`:

```css
@import "tailwindcss";
@import "./maros-theme.css";
```

(Imports must stay at the top of the file, before any rule.)

What this gives you: `bg-navy`, `text-brand-blue`, `bg-soft-teal`, `border-brand-blue/30`, `rounded-md/lg/xl`, `shadow-card`, `font-brand`, `bg-background`, `text-muted-foreground`, `ring-ring`, plus the `surface`, `tabular`, `intro-mark`, `intro-path`, `intro-progress`, `auth-form-enter` utilities. If a class from the docs doesn't render, the theme isn't imported — do **not** hardcode a hex value.

## 2. Root layout — RTL + fonts

`app/layout.js`:

```jsx
import "./globals.css";

export const metadata = { title: "MAROS", description: "Better Access · Better Care" };

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&family=Outfit:wght@500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}
```

Weights are capped at 700 on purpose — the system forbids 800/900. (Optional upgrade: `next/font/google` with `Cairo` + `Outfit`, then point `--font-sans-stack` / `--font-brand-stack` at the generated variables in `maros-theme.css`.)

## 3. Formatting helpers

Create `lib/format.js` — money and digits must never be formatted inline:

```js
const ar = new Intl.NumberFormat("ar-EG");
export const n = (v) => ar.format(v);                       // ١٢٣
export const egp = (v) => `${ar.format(v)} ج.م`;            // ١٢٣ ج.م
```

Prices/quantities always carry the `tabular` utility.

## 4. Structure to follow

```
app/
  layout.js            ← RTL + fonts + globals
  globals.css          ← tailwindcss + maros-theme.css
  maros-theme.css      ← the design tokens (from design system/)
  <route>/page.js      ← screens; containers use max-w-6xl px-4 py-4 md:px-6 md:py-8
components/
  maros.jsx            ← shared product components (recipes: docs/COMPONENTS.md)
lib/
  data.js              ← catalog + n() / egp() formatting helpers
```

## 5. Verification checklist

- [ ] `bg-navy` renders `oklch(0.3 0.09 255)` (deep navy), `bg-teal` renders `oklch(0.54 0.11 178)`.
- [ ] Default `border` on any element is `#E2E8F1` without adding `border-border`.
- [ ] A card with `className="surface"` shows white + 1px border + 10px radius + the faint shadow.
- [ ] `<html>` is `lang="ar" dir="rtl"`; no `ml-/mr-/text-left/text-right` anywhere.
- [ ] Body text is `#172A41`, headings navy — no pure black.
- [ ] Prices use `tabular` + `egp()`.
- [ ] Night mode does not flip colors (dark block removed).
- [ ] `npm run build` passes.
