"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads service data into a screen with loading / error / reload support.
 * `key` must be a stable string describing the inputs (avoid object identity).
 * State updates are deferred into an async callback so React Compiler's
 * set-state-in-effect rule is respected.
 */
export function useAsyncData(loader, key = "") {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [nonce, setNonce] = useState(0);
  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      setError(null);
      try {
        const result = await loaderRef.current();
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) setError(err?.message ?? "حدث خطأ أثناء تحميل البيانات.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [key, nonce]);

  const reload = useCallback(() => setNonce((n) => n + 1), []);
  return { data, loading, error, reload };
}
