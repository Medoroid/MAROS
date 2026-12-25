import { AuthCodeError, AuthErrorCode } from "./errors";

export type DataMode = "http" | "mock";

/**
 * Canonical reader for the data mode environment flag.
 *
 * - "http" -> real DawaLink backend (lib/auth/http-session.js)
 * - "mock" -> local demo services
 * - anything else (including unset) -> fail fast with INVALID_DATA_MODE
 */
export function getDataMode(): DataMode {
  const mode = process.env.NEXT_PUBLIC_DATA_MODE;
  if (mode === "http" || mode === "mock") return mode;
  throw new AuthCodeError(
    AuthErrorCode.INVALID_DATA_MODE,
    `Invalid NEXT_PUBLIC_DATA_MODE: ${mode}`,
  );
}

export function isHttpDataMode(): boolean {
  return getDataMode() === "http";
}
