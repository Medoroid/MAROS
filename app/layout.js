import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata = {
  title: "MAROS — توصيل الأدوية",
  description: "MAROS: اطلب دواءك من أقرب صيدلية وتابع التوصيل لحد باب البيت.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Design-system-verified font loading (Cairo 400-700 + Outfit 500/700, display=swap).
            Lives in the root layout — the App Router equivalent of _document. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700&family=Outfit:wght@500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
