// MARO Platform - API Client
// Centralized HTTP client for backend communication.
// Handles auth token injection, automatic refresh-and-retry on 401,
// multipart uploads and authenticated binary downloads.

import type { ApiErrorResponse } from "@/types/api";
import {
  ensureFreshToken,
  getAccessToken as getSessionAccessToken,
  getRefreshToken,
  refreshSession,
} from "../../../lib/auth/http-session";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5050/api";
const API_TIMEOUT = parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || "30000", 10);

// Token storage key
const TOKEN_STORAGE_KEY = "maros-auth-token";
const REFRESH_TOKEN_STORAGE_KEY = "maros-refresh-token";

const SESSION_EXPIRED_MESSAGE = "انتهت الجلسة، يرجى تسجيل الدخول مجددًا.";

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
  timeout?: number;
  skipAuth?: boolean;
}

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public details?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function buildUrl(endpoint: string, params?: Record<string, string | number | boolean | undefined>): string {
  const url = new URL(`${API_BASE_URL}${endpoint}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });
  }
  return url.toString();
}

function normalizeEndpoint(endpoint: string): string {
  const prefixed = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  // Callers may pass either "/orders/1" (relative to the API base) or the
  // full documented path "/api/orders/1". Avoid duplicating the "/api" segment.
  if (prefixed.startsWith("/api/") && /\/api\/?$/.test(API_BASE_URL)) {
    return prefixed.slice(4);
  }
  return prefixed;
}

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setAuthToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

function clearAuthToken(): void {
  if (typeof window !== "undefined") {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
    } catch {
      /* storage may be unavailable */
    }
  }
}

/**
 * Resolve the access token for a request, proactively rotating the refresh
 * token when the stored access token is expired or about to expire.
 */
async function resolveAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return getAuthToken();
  const refreshToken = getRefreshToken();
  if (refreshToken) {
    const fresh = await ensureFreshToken();
    if (!fresh) {
      const stillHasToken = getSessionAccessToken() || getAuthToken();
      if (!stillHasToken) {
        throw new ApiError(SESSION_EXPIRED_MESSAGE, 401, "SESSION_EXPIRED");
      }
    }
  }
  return getSessionAccessToken() || getAuthToken();
}

function hasHeader(headers: Record<string, string>, name: string): boolean {
  const lower = name.toLowerCase();
  return Object.keys(headers).some((key) => key.toLowerCase() === lower);
}

function normalizeHeaders(headers: HeadersInit | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!headers) return result;
  if (typeof Headers !== "undefined" && headers instanceof Headers) {
    headers.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }
  if (Array.isArray(headers)) {
    headers.forEach(([key, value]) => {
      result[key] = value;
    });
    return result;
  }
  Object.assign(result, headers as Record<string, string>);
  return result;
}

function isJsonBody(body: BodyInit | null | undefined): boolean {
  if (typeof body === "string") return true;
  if (body === undefined || body === null) return true;
  // FormData, Blob, URLSearchParams, ArrayBuffer, streams: let fetch set the
  // correct Content-Type (including the multipart boundary).
  return false;
}

async function handleResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type");
  const isJson = contentType?.includes("application/json");

  if (!response.ok) {
    let errorData: ApiErrorResponse | undefined;
    if (isJson) {
      try {
        errorData = await response.json();
      } catch {
        // Ignore JSON parse errors
      }
    }

    const message = errorData?.message || response.statusText || "Request failed";
    const code = errorData?.error || `HTTP_${response.status}`;
    const details = errorData?.details;

    throw new ApiError(message, response.status, code, details);
  }

  if (response.status === 204 || response.headers.get("content-length") === "0") {
    return undefined as T;
  }

  if (isJson) {
    return response.json();
  }

  return response.text() as T;
}

function normalizeFetchError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof DOMException && error.name === "AbortError") {
    return new ApiError("Request timeout", 408, "TIMEOUT");
  }
  if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) {
    return new ApiError("Request timeout", 408, "TIMEOUT");
  }
  if (error instanceof TypeError) {
    return new ApiError("Network error - unable to reach server", 0, "NETWORK_ERROR");
  }
  return new ApiError(
    error instanceof Error ? error.message : "Unknown error",
    500,
    "UNKNOWN_ERROR"
  );
}

async function rawRequest(
  endpoint: string,
  options: RequestOptions = {},
  retried = false
): Promise<Response> {
  const { params, timeout = API_TIMEOUT, skipAuth = false, headers, ...fetchOptions } = options;

  const url = buildUrl(endpoint, params);
  const requestHeaders = normalizeHeaders(headers);

  // Default to JSON only for JSON/empty bodies; never override multipart or
  // binary content types (the browser must add the FormData boundary itself).
  if (isJsonBody(fetchOptions.body) && !hasHeader(requestHeaders, "Content-Type")) {
    requestHeaders["Content-Type"] = "application/json";
  }

  if (!skipAuth) {
    const token = await resolveAccessToken();
    if (token) requestHeaders["Authorization"] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  let response: Response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers: requestHeaders,
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timeoutId);
    throw normalizeFetchError(error);
  }
  clearTimeout(timeoutId);

  if (response.status === 401 && !skipAuth && !retried && getRefreshToken()) {
    const refreshed = await refreshSession();
    if (refreshed) {
      return rawRequest(endpoint, options, true);
    }
    clearAuthToken();
    throw new ApiError(SESSION_EXPIRED_MESSAGE, 401, "SESSION_EXPIRED");
  }

  return response;
}

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const response = await rawRequest(endpoint, options);
  return handleResponse<T>(response);
}

/**
 * Fetch a protected binary resource (e.g. a prescription image) with the
 * bearer token, automatic refresh-and-retry, and return it as a Blob.
 */
export async function fetchAuthenticatedBlob(endpoint: string): Promise<Blob> {
  const response = await rawRequest(normalizeEndpoint(endpoint), { method: "GET" });
  if (!response.ok) {
    // Reuse JSON error handling for a consistent ApiError.
    await handleResponse<never>(response);
  }
  return response.blob();
}

// Convenience methods
export const api = {
  get: <T>(endpoint: string, params?: RequestOptions["params"], options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "GET", params }),

  post: <T>(endpoint: string, body: unknown, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: "POST",
      body: JSON.stringify(body),
    }),

  put: <T>(endpoint: string, body: unknown, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: "PUT",
      body: JSON.stringify(body),
    }),

  patch: <T>(endpoint: string, body: unknown, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  delete: <T>(endpoint: string, options?: RequestOptions) =>
    apiRequest<T>(endpoint, { ...options, method: "DELETE" }),

  /** Multipart form upload (do not set Content-Type manually). */
  upload: <T>(endpoint: string, formData: FormData, options?: RequestOptions) =>
    apiRequest<T>(endpoint, {
      ...options,
      method: "POST",
      body: formData,
    }),
};

// Auth token management
export const auth = {
  getToken: getAuthToken,
  setToken: setAuthToken,
  clearToken: clearAuthToken,
  isAuthenticated: () => !!getAuthToken(),
};

// Error utilities
export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "An unknown error occurred";
}

export function getErrorCode(error: unknown): string {
  if (isApiError(error)) {
    return error.code;
  }
  return "UNKNOWN";
}

export function getErrorStatus(error: unknown): number {
  if (isApiError(error)) {
    return error.status;
  }
  return 0;
}

export { ApiError };
