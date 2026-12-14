"use client";

import { useIsClient } from "@/lib/hooks/use-is-client";

export function ClientOnlyWrapper({ children, fallback = null }) {
  const isClient = useIsClient();

  if (!isClient) {
    return fallback;
  }

  return children;
}