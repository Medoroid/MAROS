import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  ensureFreshToken: vi.fn(),
  getAccessToken: vi.fn(),
  getRefreshToken: vi.fn(),
  refreshSession: vi.fn(),
}));

vi.mock("../../lib/auth/http-session", () => ({
  ensureFreshToken: mocks.ensureFreshToken,
  getAccessToken: mocks.getAccessToken,
  getRefreshToken: mocks.getRefreshToken,
  refreshSession: mocks.refreshSession,
}));

import { api, apiRequest, fetchAuthenticatedBlob } from "@/lib/api/client";
import { egp, getMedicineById } from "@/lib/services/patient";

function installStorage() {
  const storage = new Map<string, string>([["maros-refresh-token", "fresh-refresh"]]);
  globalThis.window = {
    localStorage: {
      getItem: (key: string) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key: string, value: string) => storage.set(key, String(value)),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear(),
    },
  } as unknown as Window & typeof globalThis;
  return storage;
}

function response(body: unknown, status = 200, contentType = "application/json"): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 401 ? "Unauthorized" : "OK",
    headers: new Headers({ "content-type": contentType }),
    json: async () => body,
    text: async () => (typeof body === "string" ? body : JSON.stringify(body)),
    blob: async () => new Blob([String(body)], { type: contentType }),
  } as unknown as Response;
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://api.test/api");
  installStorage();
  mocks.ensureFreshToken.mockResolvedValue("fresh-access");
  mocks.getAccessToken.mockReturnValue("fresh-access");
  mocks.getRefreshToken.mockReturnValue("fresh-refresh");
  mocks.refreshSession.mockResolvedValue(true);
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  delete (globalThis as { window?: unknown }).window;
});

describe("phase 4 patient catalog helpers", () => {
  it("resolves legacy medicine m1 with a non-empty EGP price", async () => {
    const medicine = await getMedicineById("m1");
    expect(medicine).not.toBeNull();
    expect(medicine!.nameAr.length).toBeGreaterThan(0);
    expect(medicine!.price).toBeGreaterThan(0);
    expect(egp(medicine!.price)).toMatch(/ج\.م/);
  });
});

describe("api client auth refresh and payloads", () => {
  it("retries once after a 401 using refreshSession()", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock
      .mockResolvedValueOnce(response({ error: "UNAUTHORIZED", message: "Expired" }, 401))
      .mockResolvedValueOnce(response({ ok: true }));

    const result = await apiRequest<{ ok: boolean }>("/patient/profile");
    expect(result).toEqual({ ok: true });
    expect(mocks.refreshSession).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstHeaders = fetchMock.mock.calls[0][1]?.headers as Record<string, string>;
    const secondHeaders = fetchMock.mock.calls[1][1]?.headers as Record<string, string>;
    expect(firstHeaders.Authorization).toBe("Bearer fresh-access");
    expect(secondHeaders.Authorization).toBe("Bearer fresh-access");
  });

  it("does not force application/json for FormData uploads", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValueOnce(response({ uploaded: true }));

    const formData = new FormData();
    formData.append("image", new Blob(["png"], { type: "image/png" }), "rx.png");
    await api.upload("/orders/12/prescription/upload", formData);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const headers = fetchMock.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBeUndefined();
    expect(headers.Authorization).toBe("Bearer fresh-access");
    expect(fetchMock.mock.calls[0][1]?.body).toBe(formData);
  });

  it("fetches authenticated binary blobs with refresh-on-401", async () => {
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock
      .mockResolvedValueOnce(response({ error: "UNAUTHORIZED" }, 401))
      .mockResolvedValueOnce(response("image-bytes", 200, "image/png"));

    const blob = await fetchAuthenticatedBlob("/api/orders/12/prescription/image");
    expect(blob).toBeInstanceOf(Blob);
    expect(await blob.text()).toBe("image-bytes");
    expect(mocks.refreshSession).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/api\/orders\/12\/prescription\/image$/);
  });
});
