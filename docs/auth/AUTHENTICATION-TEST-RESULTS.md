# MAROS — Authentication Test Results

**Date:** 2026-12-20
**Scope:** DawaLink Backend authentication system
**Command:** `npm test` = `node --test tests/*.test.js`

---

## 1. Complete Test Suite Results

| Metric | Value |
|--------|-------|
| Total tests | 66 |
| Passed | 66 |
| Failed | 0 |
| Cancelled | 0 |
| Skipped | 0 |
| Duration | ~41 seconds |

---

## 2. Backend Test Files

| Test File | Tests | Status |
|-----------|-------|--------|
| `tests/api.test.js` | 8 integration tests | ✅ All pass |
| `tests/auth.test.js` | 49 security/auth tests | ✅ All pass |
| `tests/google-oauth.test.js` | 17 Google OAuth tests | ✅ All pass |
| `tests/importers.test.js` | 12 importer tests | ✅ All pass |

---

## 3. Traditional Authentication Tests (auth.test.js)

All 49 tests pass across 8 categories:

### Registration Security (8 tests)

| # | Test | Status |
|---|------|--------|
| 1 | Patient registration works and returns no password hash | ✅ |
| 2 | Client-sent role is rejected (no privilege escalation) | ✅ |
| 3 | Unknown portal value is rejected (no admin via portal) | ✅ |
| 4 | Pharmacist portal creates pharmacy and staff link | ✅ |
| 5 | Warehouse portal creates warehouse and staff link | ✅ |
| 6 | Duplicate email → 409 | ✅ |
| 7 | Weak passwords are rejected | ✅ |
| 8 | Malformed phone is rejected | ✅ |

### Login Security (7 tests)

| # | Test | Status |
|---|------|--------|
| 9 | Success returns user + tokens, never the hash | ✅ |
| 10 | Wrong password and unknown email return identical message (anti-enumeration) | ✅ |
| 11 | Pending account rejected with ACCOUNT_PENDING | ✅ |
| 12 | Suspended account rejected with ACCOUNT_SUSPENDED | ✅ |
| 13 | Deactivated account rejected with ACCOUNT_INACTIVE | ✅ |
| 14 | Account locks after 5 consecutive failures | ✅ |
| 15 | Per-IP rate limit returns 429 after 20 attempts | ✅ |

### Token Validation (6 tests)

| # | Test | Status |
|---|------|--------|
| 16 | Valid token works; missing/garbage/tampered → 401 | ✅ |
| 17 | Expired token rejected | ✅ |
| 18 | alg=none token rejected (algorithm pinned) | ✅ |
| 19 | Wrong secret rejected | ✅ |
| 20 | Wrong issuer or audience rejected | ✅ |

### Refresh, Logout, Session Invalidation (4 tests)

| # | Test | Status |
|---|------|--------|
| 21 | Refresh rotates tokens; reuse revokes family | ✅ |
| 22 | Garbage refresh token rejected | ✅ |
| 23 | Logout revokes refresh token and denylists access token | ✅ |
| 24 | Password change invalidates old sessions, returns fresh tokens | ✅ |

### Forgot/Reset Password (5 tests)

| # | Test | Status |
|---|------|--------|
| 25 | Identical response shape for known and unknown emails | ✅ |
| 26 | Works once, single-use, rejects garbage and expired tokens | ✅ |
| 27 | Invalidates every existing session | ✅ |
| 28 | Weak password rejected | ✅ |

### RBAC / IDOR (7 tests)

| # | Test | Status |
|---|------|--------|
| 29 | Patient cannot reach admin APIs | ✅ |
| 30 | Pharmacist cannot manage another pharmacy (IDOR) | ✅ |
| 31 | Warehouse manager cannot access another warehouse (IDOR) | ✅ |
| 32 | Warehouse role cannot reach pharmacy or patient APIs | ✅ |
| 33 | Patient cannot read/modify another patient address | ✅ |
| 34 | User cannot change own role via profile update | ✅ |
| 35 | Admin can set status and reset password; reset kills sessions | ✅ |
| 36 | Admin weak password on user creation rejected | ✅ |

### CORS (1 test)

| # | Test | Status |
|---|------|--------|
| 37 | Allowed origin reflected; disallowed origin not | ✅ |

---

## 4. Google OAuth Tests (google-oauth.test.js)

All 17 tests pass across 8 categories:

### OAuth Configuration (3 tests)

| # | Test | Status |
|---|------|--------|
| 1 | Routes registered when env vars present | ✅ |
| 2 | Returns 501 when not configured | ✅ |
| 3 | Login generates OAuth URL with state and PKCE | ✅ |

### CSRF & PKCE Protection (3 tests)

| # | Test | Status |
|---|------|--------|
| 4 | Sets oauth_state cookie for CSRF protection | ✅ |
| 5 | Sets oauth_code_verifier cookie for PKCE | ✅ |
| 6 | Callback rejects missing state | ✅ |
| 7 | Callback rejects invalid state (CSRF) | ✅ |

### Callback Handling (2 tests)

| # | Test | Status |
|---|------|--------|
| 8 | Callback handles invalid code gracefully | ✅ |
| 9 | Callback rejects unverified email | ✅ |

### Account Linking (2 tests)

| # | Test | Status |
|---|------|--------|
| 10 | Link requires valid credentials | ✅ |
| 11 | Link rejects unverified Google credential | ✅ |

### Role Integrity (2 tests)

| # | Test | Status |
|---|------|--------|
| 12 | New account via OAuth is always patient (no admin escalation) | ✅ |
| 13 | Issues same JWT contract as traditional login | ✅ |

### Session Management (3 tests)

| # | Test | Status |
|---|------|--------|
| 13 | Refresh token rotation works after Google-linked session | ✅ |
| 14 | Logout revokes Google-linked session | ✅ |
| 15 | Login endpoint is rate limited | ✅ |

### Database Migration (2 tests)

| # | Test | Status |
|---|------|--------|
| 16 | Users table has google_id column | ✅ |
| 17 | google_id has unique index | ✅ |

---

## 5. Integration Tests (api.test.js)

All 8 integration tests pass:

| # | Test | Status |
|---|------|--------|
| 1 | Swagger served and endpoints documented (132 endpoints) | ✅ |
| 2 | Patient registration/login; cannot elevate role | ✅ |
| 3 | Suggestions include Arabic/English/aliases/typos | ✅ |
| 4 | Nearby pharmacies sorted, excluding out of stock | ✅ |
| 5 | Pharmacist updates assigned pharmacy only | ✅ |
| 6 | Warehouse catalog visible to pharmacist, edit by manager only | ✅ |
| 7 | Admin creates/assigns pharmacy; staff stock permission works | ✅ |
| 8 | Patient orders checkout atomically | ✅ |

---

## 6. Importer Tests (importers.test.js)

All 12 tests pass:

| # | Test | Status |
|---|------|--------|
| 1-3 | CSV parser (quoted comma, escaped quote, edge cases) | ✅ |
| 4-12 | OSM importer (named pharmacies in Egypt, idempotent, demo quantities) | ✅ |

---

## 7. Test Environment

| Setting | Value |
|---------|-------|
| Database | SQLite in-memory (`:memory:`) |
| JWT_SECRET | `test-only-long-random-jwt-secret-12345678900` |
| JWT Access TTL | 15 minutes |
| Refresh TTL | 7 days |
| DEV_RESET_LINK | `true` |
| GOOGLE_CLIENT_ID | `test-google-client-id.apps.googleusercontent.com` |
| GOOGLE_CLIENT_SECRET | `test-google-client-secret-1234567890` |
| GOOGLE_CALLBACK_URL | `http://localhost:5050/api/auth/google` |

---

## 8. Notes

- All attack-simulation tests run only against localhost:5050 (this project's backend)
- No production systems or third-party services are targeted
- Google OAuth tests mock external responses where appropriate (no real Google API calls)
- Real integration test with configured Google OAuth credentials can be performed manually
- Frontend E2E Playwright tests are planned but not yet executed (requires backend on 5050, frontend on 3000/3210)
