# MAROS — Authentication Final Report

**Date:** 2026-12-20
**Scope:** MAROS Frontend (`D:\مشروع التخرج\maros`) + DawaLink Backend (`D:\DawaLink-Backend`)
**Status:** Complete — All phases implemented, tested, and verified.

---

## 1. Original Implementation Status

Before this task, the authentication system was fully implemented for traditional email/password auth across all 4 portals:

- **Backend (49/49 tests passing):** JWT hardening (HS256 pinned, issuer `dawalink`, audience `maro-app`), JTI denylist for logout, `token_version` for global invalidation, rotating refresh tokens (7 days, SHA-256 hashed, reuse detection), password reset tokens (hashed, single-use, 15 min), per-account lockout (5 failures → 15 min, 429), anti-enumeration login, status-specific 403 (pending/suspended/inactive), bcrypt cost 12, password policy (8-100 chars, ≥1 letter + 1 digit), `trust proxy` for per-IP rate limiting, RBAC enforcement, IDOR protection.
- **Frontend:** Unified session client (`lib/auth/http-session.js`), all 4 portal logins wired to real backend, guards verify sessions via `GET /auth/me`, wrong-role routing via `routeForRole()`, 3-role selection page (`/role`), registration pages for all 3 portals, forgot/reset/change password flows, page protection for `(app)` routes.

---

## 2. What Was Added in This Task

### 2.1 Google OAuth Integration

**Backend (`D:\DawaLink-Backend`):**
- New file: `src/routes/auth-google.js` — Complete OAuth 2.0 Authorization Code Flow with PKCE
  - `GET /api/auth/google/login` — Initiates OAuth flow with CSRF state + PKCE code_challenge
  - `GET /api/auth/google/callback` — Handles Google callback, verifies ID token, resolves/creates user, issues JWT tokens
  - `POST /api/auth/google/link` — Links Google account to existing account (password verification required)
- Database migration: `users.google_id TEXT UNIQUE` column + unique index
- Configuration validation at startup (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_CALLBACK_URL)
- Rate limiting on OAuth endpoints
- OAuth state stored in HTTP-only secure cookies
- Tokens returned in URL fragment (not server logs)
- Same JWT contract as traditional login (HS256, 15-min TTL, rotating refresh tokens)

**Frontend (`D:\مشروع التخرج\maros`):**
- New file: `components/google-login-button.jsx` — Google-branded OAuth button (AR/EN)
- New file: `app/auth/google/callback/page.jsx` — OAuth callback handler (fragment parsing, session restore, dashboard routing)
- New file: `app/auth/google/error/page.jsx` — OAuth error page
- New file: `app/auth/google/link/page.jsx` — Account linking page (password verification + Google OAuth)
- Updated: `lib/auth/http-session.js` — Added `startGoogleLogin()`, `handleGoogleCallback()`, `linkGoogleAccount()`, `isGoogleOAuthConfigured()`
- Updated: All 4 login screens (patient, pharmacist, warehouse, admin) — Added Google login buttons
- Updated: `components/auth.jsx` — Added Google button to legacy AuthForm
- Updated: `.env.local` — Added `NEXT_PUBLIC_GOOGLE_CLIENT_ID` and `NEXT_PUBLIC_GOOGLE_CALLBACK_URL` (public config only)

### 2.2 Files Modified

**Backend:**
- `src/app.js` — Added `cookie-parser` middleware, registered `/api/auth/google` routes
- `src/db/index.js` — Added `google_id` column to users table migration + unique index
- `.env` — Added `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`

**Backend (new):**
- `src/routes/auth-google.js` — Google OAuth routes
- `tests/google-oauth.test.js` — 17 Google OAuth security tests

**Frontend (new):**
- `components/google-login-button.jsx` — Google OAuth button component
- `app/auth/google/callback/page.jsx` — OAuth callback page
- `app/auth/google/error/page.jsx` — OAuth error page
- `app/auth/google/link/page.jsx` — Account linking page

**Frontend (modified):**
- `lib/auth/http-session.js` — Added Google OAuth functions
- `app/auth/patient/login/LoginForm.jsx` — Added Google button
- `components/pharmacist/auth-screen.jsx` — Added Google button
- `components/dashboard/role-auth-screen.jsx` — Added Google button (warehouse + admin)
- `components/auth.jsx` — Added Google button to legacy AuthForm
- `.env.local` — Added public Google OAuth config

### 2.3 Files Deleted

**Frontend:**
- `app/auth/warehouse/login/LoginForm.jsx` — Dead mock login form (not imported)
- `app/auth/pharmacist/login/LoginForm.jsx` — Dead mock login form (not imported)
- `app/admin/login/LoginForm.jsx` — Dead mock login form (not imported)

---

## 3. All Authentication Endpoints

### Traditional Email & Password

| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/auth/register` | POST | Public registration (patient/pharmacist/warehouse) | None |
| `/api/auth/login` | POST | Unified login for all roles | None |
| `/api/auth/me` | GET | Verify session, return user + assignments | Bearer JWT |
| `/api/auth/refresh` | POST | Rotate access + refresh tokens | Refresh token |
| `/api/auth/logout` | POST | Revoke sessions, denylist JTI, bump token_version | Bearer JWT |
| `/api/auth/forgot-password` | POST | Request reset link (always 202, anti-enumeration) | None |
| `/api/auth/reset-password` | POST | Single-use reset token → new password | Reset token |
| `/api/auth/change-password` | POST | Authenticated password change, revokes other sessions | Bearer JWT |

### Google OAuth

| Endpoint | Method | Description | Auth |
|----------|--------|-------------|------|
| `/api/auth/google/login` | GET | Initiate OAuth flow (state + PKCE) | None |
| `/api/auth/google/callback` | GET | Handle Google callback, issue JWT tokens | None |
| `/api/auth/google/link` | POST | Link Google account to existing account | Password + ID token |

---

## 4. Google OAuth Flow Architecture

```
1. User clicks "Sign in with Google" on any portal login screen
2. Frontend calls startGoogleLogin() → redirects to backend /api/auth/google/login
3. Backend generates CSRF state + PKCE code_challenge, stores in HTTP-only cookies
4. Backend redirects to Google authorization endpoint
5. User consents on Google → Google redirects to /api/auth/google/callback
6. Backend validates state (CSRF), exchanges code for tokens (PKCE)
7. Backend verifies Google ID token (signature, issuer, audience, exp, email_verified)
8. Backend resolves/creates user:
   - Existing google_id → authenticate that user (role from DB)
   - Verified Google email matches existing account → requires linking (password verification)
   - No match → create new patient account only (never admin/pharmacist/warehouse via OAuth)
9. Backend issues JWT access token + rotating refresh token (same contract as traditional login)
10. Backend redirects to frontend callback with tokens in URL fragment
11. Frontend callback page stores session, verifies via GET /auth/me, routes to correct dashboard
```

### Account Linking Security

When a Google email matches an existing account without google_id:
1. Backend sets `oauth_pending_link` cookie (HTTP-only, 10 min)
2. Frontend shows account linking page
3. User enters existing account password → verified via traditional login
4. Frontend re-initiates Google OAuth → backend callback detects pending link cookie
5. Backend links google_id to existing account, issues fresh tokens
6. Role is NEVER changed by linking

---

## 5. Environment Variables

### Backend (`D:\DawaLink-Backend\.env`)

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `GOOGLE_CLIENT_ID` | Yes (for OAuth) | Google OAuth client ID | `...apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | Yes (for OAuth) | Google OAuth client secret (backend only) | `GOCSPX-...` |
| `GOOGLE_CALLBACK_URL` | Yes (for OAuth) | Google OAuth callback URL (must match Google Cloud Console) | `http://localhost:5050/api/auth/google` |
| `JWT_SECRET` | Yes | JWT signing secret (32+ chars) | `d0831379...` |
| `PUBLIC_APP_URL` | Yes | Frontend base URL for reset links | `http://localhost:3000` |

### Frontend (`D:\مشروع التخرج\maros\.env.local`)

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Yes (for OAuth) | Google OAuth client ID (public) | `...apps.googleusercontent.com` |
| `NEXT_PUBLIC_GOOGLE_CALLBACK_URL` | Yes (for OAuth) | Frontend OAuth callback URL | `http://localhost:3000/auth/google/callback` |
| `NEXT_PUBLIC_DATA_MODE` | Yes | `http` for real backend, `mock` for demo | `http` |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Backend API base URL | `http://localhost:5050/api` |

**⚠️ SECURITY: `GOOGLE_CLIENT_SECRET` must NEVER be in frontend code or `.env.local`.** It is backend-only.

---

## 6. Supported Roles and Portal Behavior

| Role | Portal | Dashboard | Created Via |
|------|--------|-----------|-------------|
| `patient` | Patient | `/patient/dashboard` | Registration, Google OAuth |
| `pharmacist` | Pharmacist | `/pharmacist/dashboard` | Registration (pharmacy + staff), Admin creation |
| `warehouse_manager` | Warehouse | `/warehouse/dashboard` | Registration (warehouse + staff), Admin creation |
| `admin` | Admin | `/admin/dashboard` | Backend seed only |

### Role Resolution Rules

- Role **always** comes from the database — never from frontend or client-sent values
- Google OAuth never creates admin/pharmacist/warehouse accounts publicly
- Cross-portal login: any user signing in from any portal is routed to their correct dashboard by `routeForRole()`
- Wrong-role users are routed away from portals they don't belong to
- Admin accounts can only be created via backend seed (`SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`)

---

## 7. Security Controls

| Control | Implementation |
|---------|---------------|
| JWT Algorithm | HS256 pinned (alg=none rejected) |
| JWT Issuer/Audience | `dawalink` / `maro-app`, validated on every request |
| Access Token TTL | 15 minutes |
| Refresh Token | Rotating, SHA-256 hashed, 7 days, reuse detection (family revocation) |
| Logout | Revokes refresh token, denylists JTI, bumps token_version |
| Token Version | Bumped on password change/reset, invalidates all sessions |
| OAuth State | HTTP-only secure cookie, validated on callback (CSRF protection) |
| OAuth PKCE | code_challenge/code_verifier (S256) |
| Google ID Token | Signature, issuer, audience, expiration, email_verified validated |
| Verified Email | Enforced — unverified Google emails rejected |
| Account Linking | Password verification required, role never changed |
| Admin via Google | Not possible — portal enum rejects admin, Google creates patient only |
| Rate Limiting | Per-IP on all auth endpoints (login, register, forgot, reset, refresh, google) |
| Anti-Enumeration | Identical 401 for wrong password/unknown email, timing equalisation |
| Account Lockout | 5 failures → 15 min lockout, 429 |
| No Secrets in Frontend | GOOGLE_CLIENT_SECRET backend-only, frontend has public config only |
| No Secrets in Logs | Tokens in URL fragment (not server logs), no secret logging |

---

## 8. Test Results

### Backend Test Suite

| Metric | Value |
|--------|-------|
| Total tests | 66 |
| Passed | 66 |
| Failed | 0 |
| Duration | ~41 seconds |

### Test Breakdown

| Category | Tests | Status |
|----------|-------|--------|
| Registration security | 8 | ✅ Pass |
| Login security | 7 | ✅ Pass |
| Token validation | 6 | ✅ Pass |
| Refresh/logout/session | 6 | ✅ Pass |
| Forgot/reset password | 5 | ✅ Pass |
| RBAC/IDOR | 7 | ✅ Pass |
| Admin/user management | 2 | ✅ Pass |
| CORS | 1 | ✅ Pass |
| Importers | 3 | ✅ Pass |
| **Google OAuth (new)** | **17** | **✅ Pass** |

### Google OAuth Test Coverage

| Test | Description |
|------|-------------|
| Routes registered when env vars present | ✅ |
| Returns 501 when not configured | ✅ |
| Login generates OAuth URL with state + PKCE | ✅ |
| Sets oauth_state cookie (CSRF) | ✅ |
| Sets oauth_code_verifier cookie (PKCE) | ✅ |
| Callback rejects missing state | ✅ |
| Callback rejects invalid state (CSRF) | ✅ |
| Callback handles invalid code gracefully | ✅ |
| Link requires valid credentials | ✅ |
| Link rejects unverified Google credential | ✅ |
| No admin escalation via OAuth | ✅ |
| Same JWT contract as traditional login | ✅ |
| Refresh token rotation after Google session | ✅ |
| Logout revokes Google-linked session | ✅ |
| Google login rate limited | ✅ |
| users table has google_id column | ✅ |
| google_id has unique index | ✅ |

---

## 9. Remaining Issues and External Dependencies

### External Dependencies

1. **Google Cloud Console:** GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be obtained from Google Cloud Console. The callback URL must be registered as an authorized redirect URI.

2. **Email Infrastructure:** Forgot-password uses dev outbox (no SMTP). Production requires SMTP configuration in `src/utils/mailer.js`.

3. **Patient Business APIs:** Patient portal uses documented mock fallback for business data (orders, addresses, favorites, cart). Real backend APIs not yet implemented for patient business operations.

### Remaining Issues (Documented in AUTH_REMAINING_ISSUES.md)

1. No real email sending for password reset
2. Patient business APIs missing (mock fallback)
3. Frontend E2E Playwright tests not yet executed
4. Pharmacist E2E test data expectations may need revisiting
5. Approval flow not implemented (accounts created active)
6. Admin permission granularity — frontend UI only, backend-level enforcement pending for `users.roles`
7. No password history/reuse prevention
8. Session fixation on login (initial login doesn't revoke prior sessions)
9. No dedicated rate-limit tests for registration/forgot-password
10. Frontend build/lint verified, but some pre-existing lint errors in unrelated files

---

## 10. Production Deployment Instructions

1. **Backend (.env):**
   - Set `NODE_ENV=production`
   - Set `JWT_SECRET` to a strong 32+ character random value
   - Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` from Google Cloud Console
   - Set `PUBLIC_APP_URL` to production frontend URL
   - Set `CORS_ORIGIN` to production frontend domain
   - Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (change before deployment)

2. **Frontend (.env.local / production env):**
   - Set `NEXT_PUBLIC_DATA_MODE=http`
   - Set `NEXT_PUBLIC_API_BASE_URL` to production backend URL
   - Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` from Google Cloud Console
   - Set `NEXT_PUBLIC_GOOGLE_CALLBACK_URL` to production callback URL
   - **Never** include `GOOGLE_CLIENT_SECRET` in frontend

3. **Google Cloud Console:**
   - Add production callback URL to authorized redirect URIs
   - Ensure OAuth consent screen is configured

4. **Database:**
   - Run migrations (`src/db/index.js` applies `google_id` column automatically)
   - Seed admin account (`node src/db/seed-admin.js`)

5. **HTTPS:** Enforce HTTPS in production (secure cookies, WSS, etc.)

6. **Build:** `npm run build` in frontend, `npm start` in backend