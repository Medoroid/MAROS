# MARO — Authentication Implementation Report

**Date:** 2026-12-14
**Scope:** Frontend (`D:\مشروع التخرج\maros`) + Backend (`D:\DawaLink-Backend`)
**Status:** Implemented and verified (49/49 backend tests pass)

---

## 1. Overview

This report documents the full authentication system implementation across both repositories, completing Phase 2 API tiers and the comprehensive auth audit/hardening task. The system provides:

- Unified real API authentication for all MARO roles (Patient, Pharmacist, Warehouse Manager, Admin)
- Role always derived from backend/DB — never from frontend selection or client-sent values
- Super Admin excluded from public registration; accessible only via secure backend seed
- Cross-portal login: any user signs in from any portal and is routed to their correct dashboard by real backend role
- JWT session security: pinned HS256, issuer/audience validation, jti denylist, token_version invalidation, rotating refresh tokens
- Complete RBAC isolation with no role-escalation or IDOR gaps
- Password security: bcrypt cost 12, policy enforcement (8–100 chars, ≥1 letter, ≥1 digit)
- Per-account lockout (5 failures → 15 min, 429), anti-enumeration generic 401
- Forgot/reset/change password flow with hashed, single-use, 15-minute reset tokens

---

## 2. Backend Implementation (`D:\DawaLink-Backend`)

### 2.1 Auth Endpoints (`src/routes/auth.js`)

| Endpoint | Method | Description | Auth |
|---|---|---|---|
| `/api/auth/register` | POST | Public registration (patient/pharmacist/warehouse) | None |
| `/api/auth/login` | POST | Unified login, anti-enumeration, lockout | None |
| `/api/auth/me` | GET | Verify session, return user + assignments | Bearer JWT |
| `/api/auth/refresh` | POST | Rotate access + refresh tokens | Refresh token |
| `/api/auth/logout` | POST | Revoke sessions, denylist JTI, bump token_version | Bearer JWT |
| `/api/auth/forgot-password` | POST | Request reset link (always 202, anti-enumeration) | None |
| `/api/auth/reset-password` | POST | Single-use reset token → new password | Reset token |
| `/api/auth/change-password` | POST | Authenticated password change, revokes other sessions | Bearer JWT |

### 2.2 Registration Design

- `portal` field enum: `patient` \| `pharmacist` \| `warehouse` (strict Zod schema)
- Client-sent `role` is rejected; `portal: 'admin'` is rejected
- Role derived server-side via `ROLE_BY_PORTAL` mapping
- Pharmacist: creates `pharmacies` row + `pharmacy_staff` link
- Warehouse: creates `warehouses` row + `warehouse_staff` link
- Account created `active` (no approval flow in current business model)
- Status column supports `active`/`pending`/`suspended` for admin use

### 2.3 Login Design

- Generic 401 message for wrong password / unknown email (anti-enumeration)
- Timing equalisation: bcrypt verify run even for unknown emails
- Status-specific 403 only after correct password: `ACCOUNT_PENDING`, `ACCOUNT_SUSPENDED`, `ACCOUNT_INACTIVE`
- Per-account lockout: 5 failures → 15 min lockout, HTTP 429
- Async bcrypt cost 12

### 2.4 JWT Security (`src/middleware/auth.js`)

- Algorithm pinned: HS256 only (alg=none rejected)
- Issuer: `dawalink`, Audience: `maro-app`
- Access TTL: 15 minutes (`JWT_ACCESS_EXPIRES_IN`)
- Refresh TTL: 7 days (`JWT_REFRESH_EXPIRES_IN_DAYS`)
- JTI denylist for logout (`revokeJti`)
- `token_version` column for global session invalidation
- Status check on every authenticated request
- Exports `signAccessToken`, `ALGORITHM`, `ISSUER`, `AUDIENCE`

### 2.5 Refresh Token Rotation (`src/routes/auth.js`)

- Refresh tokens stored SHA-256 hashed in `refresh_tokens` table
- Reuse detection: reusing a revoked refresh token revokes the entire token family
- On success: old refresh token revoked, new access + refresh pair issued

### 2.6 Password Reset (`src/routes/auth.js`)

- Reset tokens: hashed, single-use, 15-minute TTL in `password_reset_tokens` table
- `DEV_RESET_LINK=true` (dev only, non-production): returns `devResetToken` + `devResetUrl`
- Outbox files in `data/outbox/` (no real email infrastructure — documented)
- On success: token consumed, `token_version` bumped, all sessions revoked

### 2.7 Change Password

- Requires current + new password (policy enforced)
- On success: `token_version` bumped, all other sessions revoked, fresh token pair returned

### 2.8 Admin Routes (`src/routes/admin.js`)

- POST/PATCH users: support `status` + admin password reset (revokes sessions)
- Policy enforced via `hasPermission()`
- Self-deactivation guard kept
- Password redacted in activity log

### 2.9 Database Migrations (`src/db/index.js`)

- `users.status`, `users.token_version`, `users.failed_logins`, `users.locked_until`
- New table `refresh_tokens` (id, user_id, token_hash, family_id, revoked_at, created_at, expires_at)
- New table `password_reset_tokens` (id, user_id, token_hash, used_at, expires_at)
- Indexes on user_id, token_hash, expires_at

### 2.10 App Configuration (`src/app.js`)

- `app.set('trust proxy', 'loopback')` for correct per-IP rate limiting
- `.env` updated: `JWT_ACCESS_EXPIRES_IN=15m`, `JWT_REFRESH_EXPIRES_IN_DAYS=7`, `RESET_TOKEN_TTL_MINUTES=15`, `DEV_RESET_LINK=true`, `PUBLIC_APP_URL`

---

## 3. Frontend Implementation (`D:\مشروع التخرج\maros`)

### 3.1 Unified Session Client (`lib/auth/http-session.js`)

- Single source of truth when `NEXT_PUBLIC_DATA_MODE=http`
- Access token: `maros-auth-token`, Refresh token: `maros-refresh-token`, User: `maros-auth-user`
- `login(email, password)` → real backend `/api/auth/login`
- `register(payload)` → real backend `/api/auth/register`
- `logout()` → revokes server-side + clears local + legacy keys
- `refreshSession()` → rotating refresh token with single in-flight guard
- `verifySession()` → `GET /auth/me` with pre-emptive refresh, offline-tolerant
- `authFetch()` → fetch wrapper with auth, JSON, timeout, single refresh-and-retry on 401
- `friendlyAuthError()` → Arabic-first user-safe error mapping (no technical leaks)
- `routeForRole(role)` → canonical dashboard mapping
- `passwordStrength()` / `passwordPolicyOk()` → client-side hints

### 3.2 Route Mapping (`routeForRole`)

| Backend Role | Dashboard Route |
|---|---|
| `admin` | `/admin/dashboard` |
| `pharmacist` | `/pharmacist/dashboard` |
| `warehouse_manager` | `/warehouse/dashboard` |
| `patient` | `/patient/dashboard` |
| (other/unknown) | `/role` |

### 3.3 Role Selection Page (`app/role/page.jsx`)

- Three cards: Patient, Pharmacist, Warehouse (RTL, Arabic, responsive)
- Super Admin NOT listed — not a public role
- Each card: Login CTA + Register CTA
- Arabic/English labels, feature lists, gradient accents

### 3.4 Landing Page Changes (`components/landing/RoleSelection.jsx`)

- Admin link removed from public role selection
- Replaced with "عرض كل الأدوار والبوابات" → `/role`
- Note: "إدارة المنصة لا تظهر ضمن خيارات التسجيل العام"

### 3.5 Login Screens Wired

| Screen | File | Mode | Backend Wired |
|---|---|---|---|
| Patient login | `app/auth/patient/login/LoginForm.jsx` | mock→http | ✅ `mockAuthService.login` delegates to http-session |
| Pharmacist login | `components/pharmacist/auth-screen.jsx` | mock→http | ✅ `usePharmacist().login` delegates to http-session |
| Warehouse login | `components/dashboard/role-auth-screen.jsx` (scope=warehouse) | mock→http | ✅ `loginRole` delegates to http-session |
| Admin login | `components/dashboard/role-auth-screen.jsx` (scope=admin) | mock→http | ✅ `loginRole` delegates to http-session |

All login screens route by real backend role via `routeForRole()`, supporting admin cross-portal login.

### 3.6 Registration Screens

| Screen | File | Status |
|---|---|---|
| Patient register | `app/auth/patient/register/RegisterForm.jsx` | ✅ Wired to backend (portal=patient) |
| Pharmacist register | `app/pharmacist/register/page.jsx` + `components/pharmacist/register-screen.jsx` | ✅ Wired (portal=pharmacist, pharmacyName/city/address) |
| Warehouse register | `app/warehouse/register/page.jsx` + `components/dashboard/warehouse-register-screen.jsx` | ✅ Wired (portal=warehouse, warehouseName/city/address) |

### 3.7 Password Flows

| Flow | File | Status |
|---|---|---|
| Forgot password | `app/auth/patient/forgot-password/ForgotPasswordForm.jsx` + legacy `components/auth.jsx` (forgot/reset modes) | ✅ Wired to `/api/auth/forgot-password` |
| Reset password | `components/auth.jsx` (reset mode) + backend dev link support | ✅ Wired to `/api/auth/reset-password` |
| Change password | `components/change-password-card.jsx` + `app/patient/settings/SettingsClient.jsx` | ✅ Wired to `/api/auth/change-password` |

### 3.8 Guards & Session Verification

| Guard/Provider | File | HTTP Mode Behaviour |
|---|---|---|
| Patient Guard | `components/patient/PatientGuard.jsx` | `verifySession()` via `mockAuthService.getCurrentUser()` facade; wrong-role routing |
| Pharmacist Provider | `components/pharmacist/pharmacist-provider.jsx` | `verifySession()` + wrong-role routing |
| Warehouse Provider | `components/warehouse/warehouse-provider.jsx` | `verifySession()` + wrong-role routing |
| Admin Provider | `components/admin/admin-provider.jsx` | `verifySession()` + wrong-role routing |

### 3.9 Protected Routes (`app/(app)`)

- cart, checkout, orders, orders/[id], favorites, notifications, account, addresses, addresses/edit — all wrapped in `PatientGuard`
- No mock auth in HTTP mode — all auth flows call real backend API

---

## 4. No Secrets in Frontend

- No JWT secrets, signing keys, or backend credentials in frontend source
- `NEXT_PUBLIC_DATA_MODE=http`, `NEXT_PUBLIC_API_BASE_URL=http://localhost:5050/api` in `.env.local` (public config only)
- All secrets remain backend-only

---

## 5. Definition of Done Status

| Criterion | Status |
|---|---|
| 3-role selection page | ✅ `/role` page, patient/pharmacist/warehouse |
| Correct login/register per role | ✅ All wired to real backend |
| Admin cross-portal login | ✅ `routeForRole()` redirects by backend role |
| Backend role routing | ✅ Role from DB only, never client-sent |
| Real API for all auth ops | ✅ Register/login/me/refresh/logout/forgot/reset/change |
| JWT/session works | ✅ HS256 pinned, issuer/audience, jti denylist, token_version |
| Logout | ✅ Revokes refresh token + denylists JTI + bumps version |
| Page protection | ✅ Guards on all protected routes |
| Backend RBAC | ✅ Policy enforced, 49/49 tests pass |
| No role-escalation/IDOR gaps | ✅ Tested in auth.test.js |
| Password security | ✅ bcrypt cost 12, policy enforced |
| No mock auth in HTTP mode | ✅ `mockAuthService` delegates to http-session |
| Critical tests pass | ✅ 49/49 backend tests |
| No secrets in source/git | ✅ Verified |
| Complete reports | ✅ This report + 10 others in `docs/auth/` |
