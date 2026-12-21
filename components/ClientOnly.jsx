"use client";

import { useSyncExternalStore } from "react";

// Subscribe is a no-op: the "external system" here is simply the fact that
// the browser has mounted. Reading a constant snapshot keeps the value stable,
// which useSyncExternalStore requires.
const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function ClientOnly({ children, fallback = null }) {
  const mounted = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);
  if (!mounted) return fallback;
  return children;
}
