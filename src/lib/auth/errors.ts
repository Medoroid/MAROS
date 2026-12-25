/**
 * Unified authentication error codes and Arabic user-facing messages.
 *
 * Every auth failure in the frontend must carry one of these codes — never a
 * free-form string. Backend codes that are not part of the canonical set are
 * mapped explicitly so UI code can always rely on `AuthErrorCode`.
 */

export const AuthErrorCode = {
  // Required canonical codes
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  OAUTH_STATE_MISMATCH: "OAUTH_STATE_MISMATCH",
  EMAIL_NOT_VERIFIED: "EMAIL_NOT_VERIFIED",
  ACCOUNT_LINK_CONFLICT: "ACCOUNT_LINK_CONFLICT",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  INVALID_DATA_MODE: "INVALID_DATA_MODE",

  // Supporting auth/network codes
  NETWORK_ERROR: "NETWORK_ERROR",
  TIMEOUT: "TIMEOUT",
  RATE_LIMITED: "RATE_LIMITED",
  ACCOUNT_PENDING: "ACCOUNT_PENDING",
  ACCOUNT_SUSPENDED: "ACCOUNT_SUSPENDED",
  ACCOUNT_INACTIVE: "ACCOUNT_INACTIVE",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  INVALID_TOKEN: "INVALID_TOKEN",
  NOT_IMPLEMENTED: "NOT_IMPLEMENTED",
  BAD_RESPONSE: "BAD_RESPONSE",
  OAUTH_ERROR: "OAUTH_ERROR",
  OAUTH_MISSING_TOKENS: "OAUTH_MISSING_TOKENS",
  PROFILE_FETCH_FAILED: "PROFILE_FETCH_FAILED",
  SERVER_ERROR: "SERVER_ERROR",
  UNKNOWN: "UNKNOWN",
} as const;

export type AuthErrorCode = (typeof AuthErrorCode)[keyof typeof AuthErrorCode];

export const AUTH_ERROR_MESSAGES_AR: Record<AuthErrorCode, string> = {
  INVALID_CREDENTIALS: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
  OAUTH_STATE_MISMATCH:
    "انتهت صلاحية جلسة تسجيل الدخول عبر Google أو أن الطلب غير صالح. أعد المحاولة.",
  EMAIL_NOT_VERIFIED: "بريدك الإلكتروني على Google غير موثّق. فعّل البريد ثم أعد المحاولة.",
  ACCOUNT_LINK_CONFLICT: "هذا الحساب مرتبط بحساب Google آخر. يرجى التواصل مع الدعم.",
  SESSION_EXPIRED: "انتهت الجلسة، يرجى تسجيل الدخول مجددًا.",
  INVALID_DATA_MODE: "إعداد وضع البيانات (NEXT_PUBLIC_DATA_MODE) غير صالح.",
  NETWORK_ERROR: "تعذّر الاتصال بالخادم. تحقق من اتصالك بالإنترنت.",
  TIMEOUT: "انتهت مهلة الاتصال بالخادم. حاول مجددًا.",
  RATE_LIMITED: "محاولات كثيرة. يرجى المحاولة بعد قليل.",
  ACCOUNT_PENDING: "الحساب غير مفعل بعد — في انتظار موافقة الإدارة.",
  ACCOUNT_SUSPENDED: "الحساب موقوف. يرجى التواصل مع إدارة المنصة.",
  ACCOUNT_INACTIVE: "الحساب غير نشط. يرجى التواصل مع إدارة المنصة.",
  UNAUTHORIZED: "بيانات الدخول غير صحيحة.",
  FORBIDDEN: "لا تملك صلاحية الوصول إلى هذه الصفحة.",
  NOT_FOUND: "العنصر المطلوب غير موجود.",
  CONFLICT: "هذا البريد الإلكتروني مستخدم بالفعل.",
  VALIDATION_ERROR: "البيانات المدخلة غير صحيحة.",
  INVALID_TOKEN: "رابط إعادة التعيين غير صالح أو منتهي الصلاحية.",
  NOT_IMPLEMENTED: "هذه الخدمة غير مهيأة على الخادم.",
  BAD_RESPONSE: "استجابة غير متوقعة من الخادم.",
  OAUTH_ERROR: "فشل تسجيل الدخول عبر Google. حاول مجددًا.",
  OAUTH_MISSING_TOKENS: "لم تصل بيانات الجلسة من الخادم. أعد المحاولة.",
  PROFILE_FETCH_FAILED:
    "تم التحقق من حساب Google لكن تعذّر تحميل بيانات المستخدم. حاول مجددًا.",
  SERVER_ERROR: "خطأ غير متوقع في الخادم. حاول لاحقًا.",
  UNKNOWN: "تعذّر إكمال الطلب.",
};

const CODE_VALUES = new Set<string>(Object.values(AuthErrorCode));

export function isAuthErrorCode(value: unknown): value is AuthErrorCode {
  return typeof value === "string" && CODE_VALUES.has(value);
}

/** Returns the Arabic message for any auth code. */
export function getAuthErrorMessage(code: string | null | undefined): string {
  if (isAuthErrorCode(code)) return AUTH_ERROR_MESSAGES_AR[code];
  return AUTH_ERROR_MESSAGES_AR.UNKNOWN;
}

const BACKEND_CODE_ALIASES: Record<string, AuthErrorCode> = {
  INVALID_LOGIN: AuthErrorCode.INVALID_CREDENTIALS,
  INVALID_CREDENTIALS: AuthErrorCode.INVALID_CREDENTIALS,
  INVALID_STATE: AuthErrorCode.OAUTH_STATE_MISMATCH,
  UNVERIFIED_EMAIL: AuthErrorCode.EMAIL_NOT_VERIFIED,
  GOOGLE_LINK_CONFLICT: AuthErrorCode.ACCOUNT_LINK_CONFLICT,
  TOKEN_EXPIRED: AuthErrorCode.SESSION_EXPIRED,
};

/**
 * Maps an arbitrary backend/error code onto the canonical AuthErrorCode set.
 * Returns null when nothing was provided so callers can fall back to HTTP status.
 */
export function normalizeAuthErrorCode(raw: unknown): AuthErrorCode | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value) return null;
  const upper = value.toUpperCase();
  if (isAuthErrorCode(upper)) return upper;
  if (BACKEND_CODE_ALIASES[upper]) return BACKEND_CODE_ALIASES[upper];
  if (upper.startsWith("HTTP_")) return null;
  return AuthErrorCode.UNKNOWN;
}

export function codeFromHttpStatus(status: number): AuthErrorCode {
  if (status === 400) return AuthErrorCode.VALIDATION_ERROR;
  if (status === 401) return AuthErrorCode.UNAUTHORIZED;
  if (status === 403) return AuthErrorCode.FORBIDDEN;
  if (status === 404) return AuthErrorCode.NOT_FOUND;
  if (status === 409) return AuthErrorCode.CONFLICT;
  if (status === 429) return AuthErrorCode.RATE_LIMITED;
  if (status >= 500) return AuthErrorCode.SERVER_ERROR;
  return AuthErrorCode.UNKNOWN;
}

const OAUTH_ERROR_MAP: Record<string, AuthErrorCode> = {
  invalid_state: AuthErrorCode.OAUTH_STATE_MISMATCH,
  missing_code_or_state: AuthErrorCode.OAUTH_STATE_MISMATCH,
  missing_code_verifier: AuthErrorCode.OAUTH_STATE_MISMATCH,
  unverified_email: AuthErrorCode.EMAIL_NOT_VERIFIED,
  account_inactive: AuthErrorCode.ACCOUNT_INACTIVE,
  account_link_conflict: AuthErrorCode.ACCOUNT_LINK_CONFLICT,
  provider_error: AuthErrorCode.OAUTH_ERROR,
  token_exchange_failed: AuthErrorCode.OAUTH_ERROR,
  id_token_verification_failed: AuthErrorCode.OAUTH_ERROR,
  no_id_token_payload: AuthErrorCode.OAUTH_ERROR,
  user_not_found: AuthErrorCode.OAUTH_ERROR,
};

/** Maps the `?error=` parameter produced by the Google OAuth callback to a canonical code. */
export function oauthErrorParamToCode(param: string | null | undefined): AuthErrorCode {
  if (!param) return AuthErrorCode.OAUTH_ERROR;
  const key = param.trim().toLowerCase();
  if (OAUTH_ERROR_MAP[key]) return OAUTH_ERROR_MAP[key];
  const upper = key.toUpperCase();
  if (isAuthErrorCode(upper)) return upper;
  return AuthErrorCode.OAUTH_ERROR;
}

/** Error carrying a canonical auth code and HTTP status. */
export class AuthCodeError extends Error {
  code: AuthErrorCode;
  status: number;

  constructor(code: AuthErrorCode, message?: string, status = 0) {
    super(message || getAuthErrorMessage(code));
    this.name = "AuthError";
    this.code = code;
    this.status = status;
  }
}
