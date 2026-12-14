"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * Returns false during server rendering and hydration, then true on the client.
 * Use it to defer rendering of code that depends on browser-only APIs without
 * triggering a cascading render from an effect.
 */
export function useIsClient() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
