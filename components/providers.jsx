"use client";

import { Toaster } from "sonner";
import { StoreProvider } from "@/lib/store";

/** App-wide client providers: state store + toasts (design-system standard). */
export function Providers({ children }) {
  return (
    <StoreProvider>
      {children}
      <Toaster position="top-center" dir="rtl" />
    </StoreProvider>
  );
}
