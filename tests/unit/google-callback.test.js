import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  completeGooglePendingLink,
  friendlyAuthError,
  getPendingGoogleLink,
  handleGoogleCallback,
} from "@/lib/auth/http-session";
import { AuthErrorCode } from "@/lib/auth/errors";
import { parseSessionCookieValue, SESSION_COOKIE_NAME } from "@/lib/auth/session-cookie";

const API = "http://api.test/api";

function jsonResponse(body, { status = 200 } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    },
  };
}

function setupBrowser({ hash = "", search = "", pathname = "/auth/google/callback" } = {}) {
  const storage = new Map();
  const events = [];
  const localStorage = {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
    clear: () => storage.clear(),
  };
  const location = {
    hash,
    search,
    pathname,
    href: `http://localhost:3000${pathname}${search}${hash}`,
    protocol: "http:",
    assign: vi.fn(),
  };
  const window = {
    localStorage,
    location,
    history: {
      replaceState: vi.fn((_state, _title, url) => {
        location.hash = "";
        location.search = "";
        if (typeof url === "string") location.href = `http://localhost:3000${url}`;
      }),
    },
    dispatchEvent: vi.fn((event) => {
      events.push(event);
      return true;
    }),
  };
  const document = { cookie: "", title: "MAROS" };
  globalThis.window = window;
  globalThis.location = location;
  globalThis.document = document;
  if (typeof globalThis.CustomEvent === "undefined") {
    globalThis.CustomEvent = class CustomEvent {
      constructor(type, init) {
        this.type = type;
        this.detail = init?.detail;
      }
    };
  }
  return { storage, events, location, document, window };
}

function cleanupBrowser() {
  delete globalThis.window;
  delete globalThis.location;
  delete globalThis.document;
}

function readSessionCookie(cookieHeader) {
  const entry = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE_NAME}=`));
  if (!entry) return null;
  return entry.slice(SESSION_COOKIE_NAME.length + 1);
}

const meResponse = {
  user: {
    id: 7,
    email: "patient@example.com",
    fullName: "Patient One",
    phone: "01000000000",
    role: "patient",
  },
  pharmacies: [{ id: 3, name: "Test Pharmacy" }],
  warehouses: [],
};

let consoleInfo;
let consoleWarn;

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", API);
  consoleInfo = vi.spyOn(console, "info").mockImplementation(() => {});
  consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  cleanupBrowser();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  consoleInfo?.mockRestore();
  consoleWarn?.mockRestore();
});

describe("handleGoogleCallback", () => {
  it("awaits /auth/me BEFORE storing the session and firing maros-google-success", async () => {
    const browser = setupBrowser({
      hash: "#access_token=access-1&refresh_token=refresh-1&role=patient&portal=patient",
    });
    const fetchMock = vi.fn(async (url, init) => {
      expect(String(url)).toBe(`${API}/auth/me`);
      expect(init.headers.Authorization).toBe("Bearer access-1");
      // While /auth/me is in flight, nothing may be persisted yet.
      expect(browser.storage.size).toBe(0);
      expect(browser.events.some((e) => e.type === "maros-google-success")).toBe(false);
      return jsonResponse(meResponse);
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await handleGoogleCallback();

    expect(result.ok).toBe(true);
    expect(result.session).toMatchObject({
      id: 7,
      email: "patient@example.com",
      name: "Patient One",
      role: "patient",
      pharmacyId: 3,
      fromGoogle: true,
    });
    expect(result.session.pharmacies).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Session stored only after /auth/me resolved.
    expect(browser.storage.get("maros-auth-token")).toBe("access-1");
    expect(browser.storage.get("maros-refresh-token")).toBe("refresh-1");
    expect(JSON.parse(browser.storage.get("maros-auth-user")).email).toBe("patient@example.com");

    // Success event fired once, after the profile was available.
    const successEvents = browser.events.filter((e) => e.type === "maros-google-success");
    expect(successEvents).toHaveLength(1);
    expect(successEvents[0].detail.session.email).toBe("patient@example.com");
    expect(successEvents[0].detail.role).toBe("patient");
    expect(browser.events.some((e) => e.type === "maros-google-error")).toBe(false);

    // Server-readable gate cookie mirrors role + expiry, never tokens.
    const cookieValue = readSessionCookie(browser.document.cookie);
    expect(cookieValue).toBeTruthy();
    const parsed = parseSessionCookieValue(cookieValue);
    expect(parsed.valid && parsed.role).toBe("patient");
    expect(cookieValue).not.toContain("access-1");
    expect(cookieValue).not.toContain("refresh-1");

    // Fragment is cleaned from the URL.
    expect(browser.window.history.replaceState).toHaveBeenCalled();

    // No tokens leaked to logs.
    expect(JSON.stringify(consoleInfo.mock.calls)).not.toContain("access-1");
    expect(JSON.stringify(consoleInfo.mock.calls)).not.toContain("refresh-1");
  });

  it("returns a canonical error when the code exchange failed (#error=token_exchange_failed)", async () => {
    const browser = setupBrowser({
      hash: "#error=token_exchange_failed&error_description=invalid_grant",
    });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await handleGoogleCallback();

    expect(result).toEqual({ ok: false, error: AuthErrorCode.OAUTH_ERROR });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(browser.storage.size).toBe(0);
    expect(browser.document.cookie).toBe("");
    expect(browser.events.some((e) => e.type === "maros-google-success")).toBe(false);
    const errorEvents = browser.events.filter((e) => e.type === "maros-google-error");
    expect(errorEvents).toHaveLength(1);
    expect(errorEvents[0].detail.error).toBe(AuthErrorCode.OAUTH_ERROR);
    expect(browser.window.history.replaceState).toHaveBeenCalled();
    // Logger received only the canonical code, never the raw description.
    expect(JSON.stringify(consoleWarn.mock.calls)).not.toContain("invalid_grant");
  });

  it("maps state mismatch errors to OAUTH_STATE_MISMATCH", async () => {
    setupBrowser({ search: "?error=invalid_state" });
    vi.stubGlobal("fetch", vi.fn());
    const result = await handleGoogleCallback();
    expect(result).toEqual({ ok: false, error: AuthErrorCode.OAUTH_STATE_MISMATCH });
  });

  it("fails with PROFILE_FETCH_FAILED when /auth/me returns an error and stores no token", async () => {
    const browser = setupBrowser({
      hash: "#access_token=access-2&refresh_token=refresh-2&role=patient",
    });
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ error: "SERVER_ERROR" }, { status: 500 })));

    const result = await handleGoogleCallback();

    expect(result).toEqual({ ok: false, error: AuthErrorCode.PROFILE_FETCH_FAILED });
    expect(browser.storage.has("maros-auth-token")).toBe(false);
    expect(browser.storage.has("maros-refresh-token")).toBe(false);
    expect(browser.storage.has("maros-auth-user")).toBe(false);
    expect(browser.document.cookie).toBe("");
    expect(browser.events.some((e) => e.type === "maros-google-success")).toBe(false);
    expect(browser.events.some((e) => e.type === "maros-google-error")).toBe(true);
    expect(JSON.stringify(consoleWarn.mock.calls)).not.toContain("access-2");
  });

  it("fails with PROFILE_FETCH_FAILED when /auth/me rejects (network error)", async () => {
    const browser = setupBrowser({
      hash: "#access_token=access-3&refresh_token=refresh-3",
    });
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw new Error("network down");
    }));

    const result = await handleGoogleCallback();

    expect(result).toEqual({ ok: false, error: AuthErrorCode.PROFILE_FETCH_FAILED });
    expect(browser.storage.size).toBe(0);
  });

  it("fails with OAUTH_MISSING_TOKENS when the fragment has no tokens", async () => {
    const browser = setupBrowser({ hash: "#role=patient" });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await handleGoogleCallback();

    expect(result).toEqual({ ok: false, error: AuthErrorCode.OAUTH_MISSING_TOKENS });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(browser.storage.size).toBe(0);
  });
});

describe("Google pending-link helpers", () => {
  it("getPendingGoogleLink reads the backend pending state with credentials", async () => {
    setupBrowser();
    const fetchMock = vi.fn(async () =>
      jsonResponse({ email: "existing@example.com", portal: "patient", role: "patient" }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const pending = await getPendingGoogleLink();

    expect(pending).toEqual({
      email: "existing@example.com",
      portal: "patient",
      role: "patient",
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe(`${API}/auth/google/pending-link`);
    expect(init.method).toBe("GET");
    expect(init.credentials).toBe("include");
  });

  it("getPendingGoogleLink returns null when no link is pending (404)", async () => {
    setupBrowser();
    vi.stubGlobal("fetch", vi.fn(async () => jsonResponse({ error: "NOT_FOUND" }, { status: 404 })));
    await expect(getPendingGoogleLink()).resolves.toBeNull();
  });

  it("completeGooglePendingLink verifies password, links, fetches /auth/me and stores the session", async () => {
    const browser = setupBrowser();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          message: "Google account linked successfully",
          user: {
            id: 9,
            email: "existing@example.com",
            fullName: "Existing User",
            phone: "0111",
            role: "patient",
          },
          token: "access-linked",
          refreshToken: "refresh-linked",
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          user: {
            id: 9,
            email: "existing@example.com",
            fullName: "Existing User",
            phone: "0111",
            role: "patient",
          },
          pharmacies: [],
          warehouses: [],
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const user = await completeGooglePendingLink({
      email: "existing@example.com",
      password: "Testing123!",
    });

    expect(user).toMatchObject({
      id: 9,
      email: "existing@example.com",
      role: "patient",
      fromGoogle: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [linkUrl, linkInit] = fetchMock.mock.calls[0];
    expect(String(linkUrl)).toBe(`${API}/auth/google/link-pending`);
    expect(linkInit.method).toBe("POST");
    expect(linkInit.credentials).toBe("include");
    expect(JSON.parse(linkInit.body)).toEqual({
      email: "existing@example.com",
      password: "Testing123!",
    });
    expect(String(fetchMock.mock.calls[1][0])).toBe(`${API}/auth/me`);

    expect(browser.storage.get("maros-auth-token")).toBe("access-linked");
    expect(browser.storage.get("maros-refresh-token")).toBe("refresh-linked");
    const cookieValue = readSessionCookie(browser.document.cookie);
    const parsed = parseSessionCookieValue(cookieValue);
    expect(parsed.valid && parsed.role).toBe("patient");
  });

  it("completeGooglePendingLink surfaces ACCOUNT_LINK_CONFLICT with an Arabic message", async () => {
    setupBrowser();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        jsonResponse(
          { error: "ACCOUNT_LINK_CONFLICT", message: "Google account already linked" },
          { status: 409 },
        ),
      ),
    );

    let error;
    try {
      await completeGooglePendingLink({ email: "a@b.com", password: "Testing123!" });
    } catch (err) {
      error = err;
    }
    expect(error).toBeTruthy();
    expect(error.code).toBe(AuthErrorCode.ACCOUNT_LINK_CONFLICT);
    expect(error.status).toBe(409);
    expect(friendlyAuthError(error)).toBe(
      "هذا الحساب مرتبط بحساب Google آخر. يرجى التواصل مع الدعم.",
    );
  });
});
