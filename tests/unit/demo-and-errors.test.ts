import { afterEach, describe, expect, it, vi } from "vitest";
import { isDemoEnabled } from "@/lib/auth/demo-mode";
import {
  AUTH_ERROR_MESSAGES_AR,
  AuthErrorCode,
  getAuthErrorMessage,
  normalizeAuthErrorCode,
  oauthErrorParamToCode,
} from "@/lib/auth/errors";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isDemoEnabled (NEXT_PUBLIC_ENABLE_DEMO)", () => {
  it("shows demo UI when the flag is explicitly true", () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO", "true");
    vi.stubEnv("NODE_ENV", "production");
    expect(isDemoEnabled()).toBe(true);
  });

  it("hides demo UI when the flag is false, even in development", () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO", "false");
    vi.stubEnv("NODE_ENV", "development");
    expect(isDemoEnabled()).toBe(false);
  });

  it("defaults to hidden in production when the flag is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(isDemoEnabled()).toBe(false);
  });

  it("defaults to visible outside production when the flag is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(isDemoEnabled()).toBe(true);
  });
});

describe("unified auth error codes", () => {
  const requiredCodes = [
    "INVALID_CREDENTIALS",
    "OAUTH_STATE_MISMATCH",
    "EMAIL_NOT_VERIFIED",
    "ACCOUNT_LINK_CONFLICT",
    "SESSION_EXPIRED",
    "INVALID_DATA_MODE",
  ];

  it("exposes every required canonical code with a non-empty Arabic message", () => {
    for (const code of requiredCodes) {
      expect(Object.values(AuthErrorCode)).toContain(code);
      const message = AUTH_ERROR_MESSAGES_AR[code as keyof typeof AUTH_ERROR_MESSAGES_AR];
      expect(typeof message).toBe("string");
      expect(message.length).toBeGreaterThan(3);
      expect(message).toMatch(/[\u0600-\u06FF]/);
    }
  });

  it("provides an Arabic message for every defined code", () => {
    for (const code of Object.values(AuthErrorCode)) {
      expect(typeof AUTH_ERROR_MESSAGES_AR[code]).toBe("string");
      expect(AUTH_ERROR_MESSAGES_AR[code].length).toBeGreaterThan(0);
      expect(getAuthErrorMessage(code)).toBe(AUTH_ERROR_MESSAGES_AR[code]);
    }
  });

  it("normalizes backend aliases to canonical codes", () => {
    expect(normalizeAuthErrorCode("INVALID_LOGIN")).toBe(AuthErrorCode.INVALID_CREDENTIALS);
    expect(normalizeAuthErrorCode("INVALID_STATE")).toBe(AuthErrorCode.OAUTH_STATE_MISMATCH);
    expect(normalizeAuthErrorCode("UNVERIFIED_EMAIL")).toBe(AuthErrorCode.EMAIL_NOT_VERIFIED);
    expect(normalizeAuthErrorCode("GOOGLE_LINK_CONFLICT")).toBe(AuthErrorCode.ACCOUNT_LINK_CONFLICT);
    expect(normalizeAuthErrorCode("TOKEN_EXPIRED")).toBe(AuthErrorCode.SESSION_EXPIRED);
    expect(normalizeAuthErrorCode("ACCOUNT_LINK_CONFLICT")).toBe(AuthErrorCode.ACCOUNT_LINK_CONFLICT);
    expect(normalizeAuthErrorCode("SOMETHING_FREE_TEXT")).toBe(AuthErrorCode.UNKNOWN);
    expect(normalizeAuthErrorCode(null)).toBeNull();
  });

  it("maps Google OAuth error parameters to canonical codes", () => {
    expect(oauthErrorParamToCode("invalid_state")).toBe(AuthErrorCode.OAUTH_STATE_MISMATCH);
    expect(oauthErrorParamToCode("unverified_email")).toBe(AuthErrorCode.EMAIL_NOT_VERIFIED);
    expect(oauthErrorParamToCode("account_link_conflict")).toBe(AuthErrorCode.ACCOUNT_LINK_CONFLICT);
    expect(oauthErrorParamToCode("token_exchange_failed")).toBe(AuthErrorCode.OAUTH_ERROR);
    expect(oauthErrorParamToCode("")).toBe(AuthErrorCode.OAUTH_ERROR);
  });
});
