# MARO Authentication System Audit

**Date:** 2026-14-12
**Scope:** MARO Frontend (`D:\مشروع التخرج\maros`) + DawaLink Backend (`D:\DawaLink-Backend`)
**Method:** Direct source inspection of actual files (not prior reports). Line numbers refer to files at audit time.

---

## 1. Executive Summary

The authentication system is **split-brained**: the backend exposes a minimal but largely sound JWT auth API (register/login/me only), while the frontend authenticates almost entirely through **mock services and localStorage**, ignoring the backend except in one flow (pharmacist portal in HTTP mode). There is **no role selection route**, **no password reset**, **no refresh/revocation**, **no backend session verification from guards**, and **admin identity is entirely frontend-trusted**.

| Area | Status |
|---|---|
| Backend login/register/me | ✅ Working, hardened basics (bcrypt 12, strict schemas, no role escalation) |
| Backend refresh/logout/forgot/reset/change password | ❌ Missing entirely |
| Backend JWT hardening | ⚠️ Secret validated, but algorithm not pinned, no issuer/audience, 12h expiry, no revocation |
| Backend RBAC | ✅ Strong (role + staff-scope checks) with minor gaps |
| Frontend role selection | ⚠️ Exists only as a landing-page section (3 roles + hidden admin link), no dedicated route |
| Frontend login (patient) | ❌ Always mock, even in HTTP mode |
| Frontend login (pharmacist) | ✅ Honours `NEXT_PUBLIC_DATA_MODE=http` |
| Frontend login (warehouse/admin) | ❌ Always mock (`role-session.js`), plaintext demo-password compare |
| Frontend registration | ❌ Patient only, mock; pharmacist/warehouse register links 404 |
| Frontend forgot/reset password | ❌ All screens fake (no network) |
| Guards / protected routes | ⚠️ Client-side only, trust localStorage role; no `middleware.js`; several unguarded routes |
| Mock auth in HTTP mode | ❌ Present for patient/warehouse/admin (violates "no mock auth in HTTP mode") |

---

## 2. Components Found (Frontend)

### 2.1 Role Selection
- `components/landing/RoleSelection.jsx` — three cards (patient `/auth/patient/login`, pharmacist `/auth/pharmacist/login`, warehouse `/auth/warehouse/login`) rendered inside `app/(landing)/landing/page.jsx`. Admin is a text link `/admin/login` (L89) — must be removed from public role selection per requirements.
- `components/landing/LandingHero.jsx` L47–67 — duplicate role CTAs.
- **No `/role` route exists.**

### 2.2 Login Pages
| Route | Mechanism | Mode-aware? | Token key |
|---|---|---|---|
| `/auth/patient/login` | `mockAuthService.login()` (fake 500 ms delay, hardcoded `demoAccounts`) | ❌ always mock | `maros-auth-v1` |
| `/pharmacist/login` | `getPharmacistService().login()` → HTTP `POST /auth/login` | ✅ | `maros-pharmacist-token` |
| `/warehouse/login` | `RoleAuthScreen` → `loginRole()` in `lib/auth/role-session.js` (plaintext demo compare) | ❌ always mock | `maros-role-session-v1:warehouse` |
| `/admin/login` | same `RoleAuthScreen scope="admin"` | ❌ always mock | `maros-role-session-v1:admin` |
| `/login`, `/signup`, `/forgot-password`, `/reset-password` | `components/auth.jsx` — **pure UI fakes** (`setTimeout 850 ms`, no session, no request) | ❌ | none |
| `/auth/pharmacist/login`, `/auth/warehouse/login` | server `redirect()` to `/pharmacist/login`, `/warehouse/login` | — | — |

Post-login redirects: patient honors `?next` (restricted to `/patient/`); pharmacist **hardcodes** `/pharmacist/dashboard` (ignores `?redirect`); warehouse/admin use `safeRedirect()` → dashboard.

### 2.3 Registration
- `/auth/patient/register` → `mockAuthService.register("patient", …)` — local account in `maros-auth-v1`. Backend register is never called from UI.
- `/auth/pharmacist/register` and `/auth/warehouse/register` links exist in orphaned `LoginForm.jsx` files but **the routes do not exist → 404**.
- `src/lib/api/services/auth.ts` L17–23 has a real `POST /auth/register` call, but it is **dead code** (see §5).

### 2.4 Forgot / Reset Password
- `/forgot-password`, `/reset-password` → fake delay, no network.
- `/auth/patient/forgot-password` → `mockAuthService.resetPassword(email)` (local `setTimeout`).
- `/warehouse/forgot-password`, `/admin/forgot-password`, `/pharmacist/forgot-password` → `setSent(true)` only; UI copy admits "no email is sent".

### 2.5 Auth Context / Store
- `lib/auth/auth-service.js` — mock patient auth singleton, session in `maros-auth-v1`, 7-day expiry, `useAuth()` hook.
- `lib/auth/role-session.js` — warehouse/admin scoped sessions (`maros-role-session-v1:*`), **compares plaintext passwords against a hardcoded demo list** (L120–122), writes `adminRole` (`admin`/`super_admin`) into localStorage; header comment admits "This is NOT production authentication."
- `components/patient/PatientGuard.jsx`, `app/pharmacist/(dashboard)/layout.jsx`, `app/warehouse/(dashboard)/layout.jsx`, `app/admin/(dashboard)/layout.jsx` — all client-side guards reading localStorage; skeletons shown while `ready` (no flash of protected content).
- **Role is 100% frontend-trusted** for patient and admin (`session.role`, `adminRole` in localStorage). Nothing revalidates against the backend.

### 2.6 Protected Routes / Gaps
- **No `middleware.js` anywhere**; no server-side route protection.
- Guards exist for: patient, pharmacist, warehouse, admin dashboards.
- **Unguarded routes:** entire `app/(app)` group — `/search`, `/cart`, `/checkout`, `/orders`, `/favorites`, `/addresses`, `/notifications`, `/medicine/[id]`, `/prescription/[id]` — no session check at all.
- Index pages (`/patient`, `/pharmacist`, `/warehouse`, `/admin`) unconditionally redirect to their dashboards.

### 2.7 API Clients
- `src/lib/api/client.ts` — central TS client: base URL, timeout (AbortController), `Authorization: Bearer` from `maros-auth-token`, error mapping (`ApiError`, `NETWORK_ERROR`, `TIMEOUT`).
- Portal adapters each with ad-hoc `request()`, **no timeout**, `credentials: "include"` (unused — no cookies anywhere):
  - `lib/pharmacist/services/http-pharmacist-service.js` → `maros-pharmacist-token`
  - `lib/warehouse/http-warehouse-service.js` → `maros-warehouse-token`
  - `lib/admin/http-admin-service.js` → `maros-admin-token`
  - `lib/pharmacist/patient-orders/services/http-patient-orders-service.js` — **sends no Authorization header at all** (bug).

### 2.8 Dead Code (root cause)
`jsconfig.json` maps `@/*` → `./*` **first**, then `./src/*`. Therefore every `@/lib/auth/auth-service` import (12 files) resolves to the **root mock** `lib/auth/auth-service.js`, never to `src/lib/auth/auth-service.ts` (the HTTP implementation). Same for `src/services/mock/auth.service.*`. The HTTP patient auth implementation is unreachable.

---

## 3. Components Found (Backend)

### 3.1 Auth Routes — `src/routes/auth.js` (35 lines, mounted at `/api/auth`)
| Endpoint | Status |
|---|---|
| `POST /api/auth/register` | ✅ patient-only, `.strict()` schema, role hardcoded `patient`, bcrypt hashSync 12, rate-limited |
| `POST /api/auth/login` | ✅ bcrypt compare, `is_active` check, rate-limited, returns `{user, token}` |
| `GET /api/auth/me` | ✅ returns user + pharmacies + warehouses |
| `POST /api/auth/refresh` | ❌ missing |
| `POST /api/auth/logout` | ❌ missing |
| `POST /api/auth/forgot-password` | ❌ missing |
| `POST /api/auth/reset-password` | ❌ missing |
| `POST /api/auth/change-password` | ❌ missing |

### 3.2 JWT — `src/middleware/auth.js`
- `jsonwebtoken@9.0.3`; secret from `process.env.JWT_SECRET`, **validated ≥32 chars and rejected if `CHANGE_THIS*`** at boot (`src/server.js:3`) — ✅ good.
- Sign: `jwt.sign({sub: String(user.id)}, secret, {expiresIn: JWT_EXPIRES_IN || '12h'})` — **algorithm not specified** (defaults HS256), **no issuer/audience/jti**, 12h lifetime.
- Verify: `jwt.verify(token, secret())` — **algorithm not pinned in app code** (library defaults to HS* for string secrets, but not explicit).
- Payload has no role → role re-read from DB each request (✅ revokes-by-database-change effect), but **no token revocation for logout**, no `token_version`.
- `allow(...roles)` role gate; `scopeAccess(type, req, locationId)` requires role **and** staff-row assignment (admin bypasses) — ✅ solid.

### 3.3 Password Hashing
- `bcryptjs@3.0.2`, **cost 12 everywhere** (register, login, admin create, all seeds) — ✅ consistent.
- All calls are `*Sync` (blocks event loop during login — minor).
- Policy: only `min(8)` — no complexity/breach checks.

### 3.4 User Schema — `src/db/index.js:16–25`
```sql
users(id, full_name, email UNIQUE COLLATE NOCASE, password_hash, phone,
      role CHECK IN ('patient','pharmacist','warehouse_manager','admin'),
      is_active CHECK IN (0,1), created_at)
```
- Roles DB-enforced (4 values). **No** `status` (pending/suspended), **no** `email_verified`, **no** `token_version`, **no** failed-login counters, **no** reset-token storage.
- Assignments via join tables `pharmacy_staff`, `warehouse_staff` — ✅ clean.

### 3.5 Rate Limiting
- `express-rate-limit@8.x`: 20 req / 15 min per IP on **register + login only** (shared counter).
- `app.set('trust proxy')` never set → behind a proxy all clients share one bucket (misconfiguration warning).

### 3.6 Registration Security — ✅ strong
- Schema `.strict()` → sending `role` = 400. Role hardcoded `'patient'`. No pharmacy/warehouse assignment fields.
- Verified by `tests/api.test.js:60–65`.
- Admin creation only via `POST /api/admin/users` behind `allow('admin')`.

### 3.7 Password Reset — ❌ does not exist
- Repo-wide grep for `forgot|reset-password|change-password|resetToken` → **0 matches**.
- No mailer dependency. No token table. Forgotten password = permanently locked account (admin PATCH can only toggle `isActive`, cannot set a password).

### 3.8 CORS / Headers / CSRF
- `helmet` enabled (CSP **disabled**), `x-powered-by` off.
- CORS allow-list from `CORS_ORIGIN` env (`localhost:3000`, `localhost:4200`, `127.0.0.1:3210`), `credentials: true`, no origin reflection — ✅.
- No CSRF layer (acceptable while auth is Bearer-header based; would be required for cookie sessions).

### 3.9 Password Hash Exposure — ✅ none
- All user queries select explicit columns; `req.user` loaded without `password_hash`; login response maps only safe fields.

### 3.10 Logging — ✅ no secrets
- Morgan logs method/URL/status/time only; no bodies or Authorization headers. Seeds print demo credentials to stdout (seed scripts only, never the server). `activity_log` stores PII (email/phone) but no passwords.

### 3.11 Live Credentials in Dev DB ⚠️
`data/dawalink.sqlite` currently contains: `admin@demo.maro` (admin), `admin@dawalink.local` (admin), `*@demo.maro` users — passwords `Admin@123456` / `demo1234` / `ChangeMe123!`. Acceptable for demo, must not ship to production.

---

## 4. Database Findings

| Item | Finding |
|---|---|
| User IDs | INTEGER PK AUTOINCREMENT ✅ |
| Emails | `COLLATE NOCASE UNIQUE`, lowercased on register ✅ |
| Password hashes | bcrypt `$2b$12$` ✅, never selected into responses ✅ |
| Roles | CHECK-constrained, server-assigned ✅ |
| Account status | only `is_active` boolean — **no pending/suspended** ❌ |
| Pharmacy assignment | `pharmacy_staff(pharmacy_id, user_id)` ✅ |
| Warehouse assignment | `warehouse_staff(warehouse_id, user_id)` ✅ |
| Verification status | none ❌ |
| Refresh tokens | none ❌ |
| Reset tokens | none ❌ |

---

## 5. Errors & Vulnerabilities Found

| # | Severity | Finding | Evidence |
|---|---|---|---|
| F1 | **High** | Warehouse & Admin login is mock with plaintext demo-password compare; real backend tokens never issued → HTTP data services can't authenticate | `lib/auth/role-session.js:113–133`; no `process.env` in file |
| F2 | **High** | Patient login always mock even in HTTP mode | `lib/auth/auth-service.js:81–109` |
| F3 | **High** | Guards trust localStorage role (incl. `adminRole`) without backend revalidation | `role-session.js:92`, guards in `app/*/(dashboard)/layout.jsx` |
| F4 | **High** | No password reset / change-password anywhere | backend grep = 0 matches |
| F5 | **Medium** | JWT: algorithm not pinned, no issuer/audience, 12h expiry, no revocation/logout | `src/middleware/auth.js:12,20` |
| F6 | **Medium** | `/login`, `/signup`, `/forgot-password`, `/reset-password` are fake UIs — "success" shown without any backend call | `components/auth.jsx:172–196,234` |
| F7 | **Medium** | Entire `app/(app)` group unguarded (cart, checkout, orders…) | grep = 0 session checks |
| F8 | **Medium** | Pharmacist/warehouse register links 404 (routes don't exist) | `app/auth/*/login/LoginForm.jsx:164` |
| F9 | **Medium** | Admin identity stored in localStorage, permission checks (`can()`) read it | `lib/admin/permissions.js:58–60` |
| F10 | **Low** | Dead HTTP auth code due to jsconfig path shadowing (`@/*` → `./*` wins) | `jsconfig.json` |
| F11 | **Low** | `http-patient-orders-service.js` sends no Authorization header | file L6–9 |
| F12 | **Low** | No `trust proxy` → rate-limit bucket shared behind proxy | `src/app.js` |
| F13 | **Low** | Sync bcrypt blocks event loop | `auth.js:19,26` |
| F14 | **Low** | Password policy = min 8 only | `auth.js:12` |
| F15 | **Info** | CSP disabled; Swagger UI persists tokens in browser storage | `src/app.js:16`, swagger config |
| F16 | **Info** | Demo credentials hardcoded in multiple frontend files | `role-session.js:33–58`, `seeds/demo-data.js:502` |
| F17 | **Low** | Pharmacist login ignores `?redirect` | `auth-screen.jsx:33` |
| F18 | **Info** | Portal adapters have no request timeout; `credentials:"include"` unused | `http-*-service.js` |

**Positive findings (verified):** no role escalation via register (`.strict()` + hardcoded role, test-covered); no `password_hash` in any response; JWT secret validated at boot and git-ignored; RBAC scope enforcement on pharmacy/warehouse resources; no passwords/tokens in logs; CORS allow-list without reflection.

---

## 6. Fix Plan (implemented in this task)

| Phase | Action | Targets |
|---|---|---|
| **A** | This audit | — |
| **B** | Create `/role` route: three role cards (patient/pharmacist/warehouse), Arabic RTL, responsive, no admin option | `app/role/page.jsx`, `components/role/*` |
| **C** | Registration: patient (backend), pharmacist + warehouse (backend with location creation + admin approval status), validation, no role escalation | `src/routes/auth.js`, register forms |
| **D** | Unified backend login service; frontend sends credentials, backend returns real role, frontend routes by **backend** role (admin from any portal → `/admin/dashboard`) | `src/routes/auth.js`, unified auth client |
| **E** | JWT: pin `HS256`, add issuer/audience/jti, short-lived access (15m) + rotating refresh tokens (7d, hashed in DB), logout revocation via denylist + `token_version` | `src/middleware/auth.js`, `refresh_tokens` table |
| **F** | bcrypt async, password complexity policy, forgot/reset (hashed single-use 15-min tokens, generic responses), change-password with session invalidation | `src/routes/auth.js`, `password_reset_tokens` table |
| **G** | Authorization matrix documented + gaps closed (warehouse scope on inventory, admin status management) | `RBAC_AUTHORIZATION_MATRIX.md`, routes |
| **H** | Guards revalidate session via `GET /auth/me` with backend token; handle expired sessions; guard `(app)` routes; no flash | guards, unified auth client |
| **I** | All auth flows call real endpoints; mock auth disabled in HTTP mode; no fake success | frontend auth modules |
| **J** | Security test suite: auth, roles, enumeration, IDOR, tampered/expired tokens, reset flow, rate limit | `tests/auth.test.js` (backend), `tests/auth-journey.spec.js` (frontend) |
| **K** | UX: loading, disabled submit, Arabic error mapping, password visibility + strength, session-expired handling | auth screens |

---

## 7. Environment Variables Involved

| Var | Where | Purpose |
|---|---|---|
| `JWT_SECRET` | backend `.env` (git-ignored) | Signing secret, ≥32 chars enforced |
| `JWT_ACCESS_EXPIRES_IN` (new) | backend `.env` | Access token lifetime (15m) |
| `JWT_REFRESH_EXPIRES_IN` (new) | backend `.env` | Refresh token lifetime (7d) |
| `CORS_ORIGIN` | backend `.env` | Allowed frontend origins |
| `NEXT_PUBLIC_API_BASE_URL` | frontend `.env.local` | Backend base URL |
| `NEXT_PUBLIC_DATA_MODE` | frontend `.env.local` | `http` → real API, `mock` → localStorage |
| `NEXT_PUBLIC_PHARMACIST_API_URL` | frontend `.env.local` | Pharmacist portal API base |
