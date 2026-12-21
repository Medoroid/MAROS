"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { startGoogleLogin, isGoogleOAuthConfigured } from "@/lib/auth/http-session";
import { toast } from "sonner";

/**
 * Google OAuth login button.
 *
 * Redirects the user to the backend OAuth endpoint which handles the full
 * Authorization Code Flow with PKCE. After Google consent, the backend issues
 * JWT tokens and redirects to the frontend callback page.
 *
 * The `portal` prop is only a hint for the backend — the actual role always
 * comes from the database after authentication.
 */
export function GoogleLoginButton({
  portal,
  redirect,
  className = "",
  disabled = false,
  loading = false,
  size = "md",
}) {
  const [busy, setBusy] = useState(false);
  const configured = isGoogleOAuthConfigured();

  const handleClick = (event) => {
    event.preventDefault();
    if (busy || disabled || !configured) return;
    setBusy(true);
    startGoogleLogin({ portal, redirect });
  };

  const variantClasses =
    size === "lg"
      ? "h-12 text-base"
      : size === "sm"
        ? "h-9 text-xs"
        : "h-11 text-sm";

  if (!configured) {
    return (
      <button
        type="button"
        disabled
        className={`w-full flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-600 shadow-sm hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ${className}`}
      >
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gray-200 text-gray-500 text-xs">
          G
        </span>
        تسجيل الدخول عبر Google (غير مهيأ)
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy || disabled}
      className={`w-full flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ${variantClasses} ${className}`}
    >
      {busy || loading ? (
        <LoaderCircle className="size-4 animate-spin text-gray-600" />
      ) : (
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-red-50 text-red-500 text-xs font-bold">
          G
        </span>
      )}
      {busy || loading ? "جاري التوجيه إلى Google…" : "تسجيل الدخول عبر Google"}
    </button>
  );
}

export function GoogleLoginButtonEn({
  portal,
  redirect,
  className = "",
  disabled = false,
  loading = false,
  size = "md",
}) {
  const [busy, setBusy] = useState(false);
  const configured = isGoogleOAuthConfigured();

  const handleClick = (event) => {
    event.preventDefault();
    if (busy || disabled || !configured) return;
    setBusy(true);
    startGoogleLogin({ portal, redirect });
  };

  const variantClasses =
    size === "lg"
      ? "h-12 text-base"
      : size === "sm"
        ? "h-9 text-xs"
        : "h-11 text-sm";

  if (!configured) {
    return (
      <button
        type="button"
        disabled
        className={`w-full flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-600 shadow-sm hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ${className}`}
      >
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gray-200 text-gray-500 text-xs">
          G
        </span>
        Sign in with Google (not configured)
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy || disabled}
      className={`w-full flex items-center justify-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none ${variantClasses} ${className}`}
    >
      {busy || loading ? (
        <LoaderCircle className="size-4 animate-spin text-gray-600" />
      ) : (
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-red-50 text-red-500 text-xs font-bold">
          G
        </span>
      )}
      {busy || loading ? "Redirecting to Google…" : "Sign in with Google"}
    </button>
  );
}
