import { afterEach, describe, expect, it, vi } from "vitest";
import { getDataMode } from "@/lib/auth/data-mode";
import { AuthErrorCode } from "@/lib/auth/errors";
import { getAuthService, httpSessionService } from "@/lib/auth";

afterEach(() => {
  vi.unstubAllEnvs();
});

function captureError(fn: () => unknown): any {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("Expected function to throw");
}

describe("getDataMode", () => {
  it("accepts http and mock", () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "http");
    expect(getDataMode()).toBe("http");
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "mock");
    expect(getDataMode()).toBe("mock");
  });

  it("fails fast on unknown values with the exact message", () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "sqlite");
    const error = captureError(() => getDataMode());
    expect(error.code).toBe(AuthErrorCode.INVALID_DATA_MODE);
    expect(error.message).toBe("Invalid NEXT_PUBLIC_DATA_MODE: sqlite");
  });

  it("fails fast when the mode is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "");
    const error = captureError(() => getDataMode());
    expect(error.code).toBe(AuthErrorCode.INVALID_DATA_MODE);
    expect(error.message).toMatch(/^Invalid NEXT_PUBLIC_DATA_MODE: /);
  });
});

describe("getAuthService selector", () => {
  it("returns the http service in http mode", () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "http");
    const service = getAuthService();
    expect(service).toBe(httpSessionService);
    expect(typeof service.login).toBe("function");
    expect(typeof service.logout).toBe("function");
    expect(typeof service.getCurrentUser).toBe("function");
  });

  it("returns the mock service in mock mode", async () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "mock");
    const { mockAuthService } = await import("../../lib/auth/auth-service.js");
    const service = getAuthService();
    expect(service).not.toBe(httpSessionService);
    expect(service).toBe(mockAuthService as unknown as typeof service);
  });

  it("throws Invalid NEXT_PUBLIC_DATA_MODE for unknown values", () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "invalid-mode");
    const error = captureError(() => getAuthService());
    expect(error.code).toBe(AuthErrorCode.INVALID_DATA_MODE);
    expect(error.message).toBe("Invalid NEXT_PUBLIC_DATA_MODE: invalid-mode");
  });

  it("throws when NEXT_PUBLIC_DATA_MODE is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_DATA_MODE", "");
    const error = captureError(() => getAuthService());
    expect(error.code).toBe(AuthErrorCode.INVALID_DATA_MODE);
  });
});
