/**
 * URL utilities for the MAROS auth system.
 * Centralizes base URL resolution to avoid duplication and inconsistencies.
 */

/**
 * Normalizes a base URL by removing trailing slashes.
 * @param url - The URL to normalize
 * @returns Normalized URL without trailing slash
 */
export function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * Gets the application base URL (the public frontend URL users open).
 * Priority:
 * 1. NEXT_PUBLIC_APP_URL (explicit production URL)
 * 2. http://localhost:3000 (development fallback only)
 *
 * @returns Normalized base URL without trailing slash
 * @throws Error when missing/invalid outside development (fail-fast)
 */
export function getAppBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (envUrl) {
    try {
      const url = new URL(envUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
      return normalizeBaseUrl(url.toString());
    } catch {
      throw new Error("NEXT_PUBLIC_APP_URL is not a valid URL");
    }
  }

  // Development fallback (never used in production/test)
  if (process.env.NODE_ENV === "development") {
    return normalizeBaseUrl("http://localhost:3000");
  }

  throw new Error("NEXT_PUBLIC_APP_URL must be set in production");
}

/**
 * Gets the DawaLink backend API base URL (used by server route handlers and
 * the browser session layer).
 * Defaults to the local backend only when not running in production.
 */
export function getBackendApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("NEXT_PUBLIC_API_BASE_URL must be set in production");
    }
    return "http://localhost:5050/api";
  }
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("Invalid protocol");
    }
    return normalizeBaseUrl(url.toString());
  } catch {
    throw new Error("NEXT_PUBLIC_API_BASE_URL is not a valid URL");
  }
}

/**
 * Frontend landing URL after Google OAuth completes (`/auth/google/callback`).
 * Note: this is NOT the Google Console redirect_uri. Google redirects to the
 * backend GOOGLE_CALLBACK_URL (`<api>/auth/google/callback`); the backend then
 * forwards the JWT fragment to this frontend page.
 */
export function getGoogleOAuthLandingUrl(): string {
  return `${getAppBaseUrl()}/auth/google/callback`;
}
