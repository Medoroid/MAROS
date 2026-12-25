import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE_NAME,
  parseSessionCookieValue,
} from "@/lib/auth/session-cookie";

/**
 * Server-side route protection for the patient portal.
 *
 * Next.js 16 renamed the `middleware.ts` convention to `proxy.ts`. This proxy
 * verifies the `maros-session` gate cookie (role + expiry, mirrored by the
 * browser session layer on login/logout) and redirects unauthenticated or
 * non-patient requests to `/login?next=<requested path>`.
 *
 * The cookie never contains tokens; real authorization still happens on the
 * DawaLink backend for every API request (Bearer JWT).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = parseSessionCookieValue(rawCookie);

  if (session.valid && session.role === "patient") {
    return NextResponse.next();
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/patient/:path*"],
};
