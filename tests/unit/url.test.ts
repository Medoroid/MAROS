import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getAppBaseUrl,
  getBackendApiBaseUrl,
  getGoogleOAuthLandingUrl,
  normalizeBaseUrl,
} from "@/lib/auth/url";
import { googleOAuthBase } from "@/lib/auth/http-session";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("normalizeBaseUrl", () => {
  it("strips trailing slashes", () => {
    expect(normalizeBaseUrl("https://app.com/")).toBe("https://app.com");
    expect(normalizeBaseUrl("https://app.com///")).toBe("https://app.com");
    expect(normalizeBaseUrl("https://app.com")).toBe("https://app.com");
  });
});

describe("getAppBaseUrl", () => {
  it("uses NEXT_PUBLIC_APP_URL and removes a trailing slash", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.com/");
    expect(getAppBaseUrl()).toBe("https://app.com");
  });

  it("falls back to localhost:3000 only in development", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(getAppBaseUrl()).toBe("http://localhost:3000");
  });

  it("rejects an empty NEXT_PUBLIC_APP_URL in production (fail-fast)", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => getAppBaseUrl()).toThrow(/NEXT_PUBLIC_APP_URL/);
  });

  it("rejects invalid URLs and non-http protocols", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "not a url");
    expect(() => getAppBaseUrl()).toThrow();
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "javascript:alert(1)");
    expect(() => getAppBaseUrl()).toThrow();
  });
});

describe("googleOAuthBase", () => {
  it("is derived solely from getAppBaseUrl (no hardcoded backend path)", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.com/");
    expect(googleOAuthBase()).toBe("https://app.com/auth/google");
  });

  it("points at the first-party /auth/google route on the app origin", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    expect(googleOAuthBase()).toBe("http://localhost:3000/auth/google");
  });
});

describe("backend URL helpers", () => {
  it("normalizes NEXT_PUBLIC_API_BASE_URL", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.com/api/");
    expect(getBackendApiBaseUrl()).toBe("https://api.example.com/api");
  });

  it("fails fast in production when the backend URL is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => getBackendApiBaseUrl()).toThrow(/NEXT_PUBLIC_API_BASE_URL/);
  });

  it("builds the Google landing URL from the app base", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.com/");
    expect(getGoogleOAuthLandingUrl()).toBe("https://app.com/auth/google/callback");
  });
});
