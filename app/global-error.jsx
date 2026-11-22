"use client";

import Link from "next/link";

/**
 * Root-level error boundary — replaces the entire root layout when it fails,
 * so it cannot rely on globals.css/Tailwind. Inline styles use the exact
 * verified design-system tokens (app/maros-theme.css) rather than invented colors.
 */
const primary = {
  height: 44,
  borderRadius: 6,
  border: "none",
  background: "oklch(0.3 0.09 255)",
  color: "oklch(1 0 0)",
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
  fontFamily: "Cairo, system-ui, sans-serif",
};
const outline = {
  ...primary,
  background: "oklch(1 0 0)",
  color: "oklch(0.3 0.09 255)",
  border: "1px solid oklch(0.93 0.013 255)",
};

export default function GlobalError({ reset }) {
  return (
    <html lang="ar" dir="rtl">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 16,
          background: "oklch(0.983 0.005 250)",
          color: "oklch(0.28 0.05 255)",
          fontFamily: "Cairo, system-ui, sans-serif",
        }}
      >
        <div
          role="alert"
          style={{
            maxWidth: 420,
            width: "100%",
            background: "oklch(1 0 0)",
            border: "1px solid oklch(0.93 0.013 255)",
            borderRadius: 12,
            padding: 32,
            textAlign: "center",
          }}
        >
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>حصلت مشكلة غير متوقعة</h1>
          <p style={{ marginTop: 8, fontSize: 14, lineHeight: 1.7, color: "oklch(0.55 0.04 257)" }}>
            التطبيق مقدرتش يفتح. جرّب تاني أو ارجع للرئيسية.
          </p>
          <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <button onClick={() => reset()} style={primary}>
              جرّب تاني
            </button>
            <Link href="/" style={outline}>
              الرئيسية
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
