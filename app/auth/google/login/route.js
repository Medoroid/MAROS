import { NextResponse } from "next/server";
import { getBackendApiBaseUrl } from "@/lib/auth/url";

export const dynamic = "force-dynamic";

/**
 * First-party Google OAuth entry point.
 *
 * The frontend OAuth base resolves to `${getAppBaseUrl()}/auth/google`, so the
 * browser navigates here first; this route forwards to the DawaLink backend
 * authorize endpoint (`/api/auth/google/login`) which owns OAuth state + PKCE
 * and redirects to Google with the configured GOOGLE_CALLBACK_URL.
 */
export function GET(request) {
  let target;
  try {
    target = new URL(`${getBackendApiBaseUrl()}/auth/google/login`);
  } catch {
    return NextResponse.json(
      { error: "CONFIG_ERROR", message: "Backend API URL is not configured" },
      { status: 500 },
    );
  }

  const incoming = new URL(request.url);
  for (const key of ["portal", "redirect"]) {
    const value = incoming.searchParams.get(key);
    if (value) target.searchParams.set(key, value);
  }

  return NextResponse.redirect(target, 307);
}
