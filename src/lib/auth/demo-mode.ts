/**
 * Single flag for demo-only UI (demo credentials, fill buttons, demo reset tools).
 *
 * `NEXT_PUBLIC_ENABLE_DEMO`:
 *  - "true"  -> demo UI visible
 *  - "false" -> hidden (use in production)
 *  - unset   -> hidden in production, visible only in development
 */
export function isDemoEnabled(): boolean {
  const flag = process.env.NEXT_PUBLIC_ENABLE_DEMO;
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.NODE_ENV !== "production";
}
