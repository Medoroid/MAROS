# MARO — Login Integration Report

**Date:** 2026-12-14
**Scope:** Frontend + Backend
**Status:** Implemented and verified (49/49 backend tests pass)

---

## 1. Overview

Login is a unified real API flow (`POST /api/auth/login`) for all MARO roles. The role always comes from the database — never from the client. Users can sign in from any portal and are redirected to their correct dashboard by the real backend role, enabling cross-portal login (e.g., an admin signing in from the patient login screen is routed to `/admin/dashboard`).

---

## 2. Backend Contract (`POST /api/auth/login`)

### Request

| Field | Type | Required |
|-------|------|----------|
| `email` | string (email) | Yes |
| `password` | string | Yes |

### Anti-Enumeration

- Generic 401 message ("Invalid credentials") for both wrong password AND unknown email
- Timing equalisation: bcrypt verification runs against a dummy hash even when the email doesn't exist, preventing timing-based email enumeration

### Status Checks (after correct password)

| Status | HTTP Code | Error Code | Message |
|--------|-----------|------------|---------|
| `active` | 200 | — | Login successful |
| `pending` | 403 | `ACCOUNT_PENDING` | Account awaiting approval |
| `suspended` | 403 | `ACCOUNT_SUSPENDED` | Account suspended by admin |
| `inactive` | 403 | `ACCOUNT_INACTIVE` | Account deactivated |

### Brute-Force Protection

- Per-account failed login counter (`failed_logins`)
- After 5 consecutive failures: account locked for 15 minutes (`locked_until`)
- Locked accounts return 429 `RATE_LIMITED`
- Successful login resets the failure counter

### Per-IP Rate Limiting

- `trust proxy` set to `'loopback'` in `app.js`
- 20 attempts per IP → 429
- Tests isolate rate-limit buckets via unique `X-Forwarded-For` IPs

### Response (200)

```json
{
  "user": { "id": 1, "full_name": "...", "email": "...", "role": "pharmacist", "token_version": 1 },
  "token": "JWT access token (HS256, 15 min TTL, issuer=dawalink, audience=maro-app)",
  "refreshToken": "Rotating refresh token (SHA-256 hashed, 7 days, single-use rotation)"
}
```

---

## 3. Frontend Login Screens

### 3.1 Patient Login (`app/auth/patient/login/LoginForm.jsx`)

- Calls `mockAuthService.login("patient", email, password)` which in http mode delegates to `httpLogin()` → `POST /api/auth/login`
- On success: checks `session.role`; if "patient" → `/patient/dashboard`, otherwise → `routeForRole(session.role)` (cross-portal routing)
- Error mapping via `friendlyAuthError()` (Arabic)

### 3.2 Pharmacist Login (`components/pharmacist/auth-screen.jsx`)

- Calls `usePharmacist().login(email, password)` which in http mode delegates to `httpLogin()`
- On success: `router.push(routeForRole(session.role))` — admin cross-portal supported
- Demo creds pre-fill button: `pharmacist@demo.maro` / `demo1234`

### 3.3 Warehouse Login (`components/dashboard/role-auth-screen.jsx`, scope=warehouse)

- Calls `loginRole("warehouse", email, password)` which in http mode delegates to `httpLogin()`
- On success: `router.replace(routeForRole(session.backendRole || session.role))`
- Demo creds pre-fill: `warehouse@demo.maro` / `demo1234`

### 3.4 Admin Login (`components/dashboard/role-auth-screen.jsx`, scope=admin)

- Same pattern as warehouse, scope=admin
- Demo cred: `admin@demo.maro` / `demo1234`

### 3.5 Legacy Auth Form (`components/auth.jsx`, modes: login/signup/forgot/reset)

- In http mode: real backend calls via `httpLogin`/`httpRegister`/`forgotPassword`/`resetPassword`
- In mock mode: original design-only behaviour preserved
- Success routing via `routeForRole(user.role)`

---

## 4. Demo Credentials

| Account | Email | Password | Role | Source |
|---------|-------|----------|------|--------|
| Patient | `patient@demo.maro` | `demo1234` | patient | Backend seed |
| Pharmacist | `pharmacist@demo.maro` | `demo1234` | pharmacist | Backend seed |
| Warehouse | `warehouse@demo.maro` | `demo1234` | warehouse_manager | Backend seed |
| Admin | `admin@demo.maro` | `demo1234` | admin | Backend seed |
| Legacy Admin | `admin@dawalink.local` | `ChangeMe123!` | admin | Backend seed (tests) |

---

## 5. Security Properties

| Property | Implementation |
|----------|---------------|
| No role from client | Backend returns role; frontend never sends or trusts client role |
| Anti-enumeration | Identical 401 for wrong password / unknown email; timing equalisation |
| Account lockout | 5 failures → 15 min, 429 |
| Status-aware | 403 with specific codes only after correct password |
| Cross-portal routing | `routeForRole()` maps backend role to correct dashboard |
| No mock in HTTP mode | All login screens call real backend API |
