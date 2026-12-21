# MARO — Auth Security Tests

**Date:** 2026-12-14
**Scope:** Backend (`D:\DawaLink-Backend\tests\auth.test.js`)
**Status:** Implemented — 37/37 security tests pass; full suite 49/49 pass

---

## 1. Test Philosophy

Phase J attack-simulation tests run only against this project's backend. Tests cover authentication, authorization, session security, and abuse resistance. No production systems or third-party services are targeted.

---

## 2. Test Categories

### 2.1 Registration Security

| Test | Description | Expected |
|------|-------------|----------|
| Patient registration works | Valid patient registration returns 201, no password hash in response | 201 |
| Client-sent role rejected | Registration with `role: admin` returns 400 | 400 |
| Unknown portal rejected | Registration with invalid `portal` value returns 400 | 400 |
| Pharmacist portal creates pharmacy+staff | Valid pharmacist registration creates pharmacy + staff link | 201 |
| Warehouse portal creates warehouse+staff | Valid warehouse registration creates warehouse + staff link | 201 |
| Duplicate email → 409 | Registering existing email returns 409 CONFLICT | 409 |
| Weak passwords rejected | Passwords failing policy (length, letter+digit) return 400 | 400 |
| Malformed phone rejected | Invalid phone format returns 400 | 400 |

### 2.2 Login Security

| Test | Description | Expected |
|------|-------------|----------|
| Login success returns tokens | Valid credentials return user + token + refreshToken, no hash | 200 |
| Wrong password = unknown email | Identical 401 message for both (anti-enumeration) | 401 |
| Pending account → 403 | Correct password, pending status → ACCOUNT_PENDING | 403 |
| Suspended account → 403 | Correct password, suspended status → ACCOUNT_SUSPENDED | 403 |
| Inactive account → 403 | Correct password, inactive status → ACCOUNT_INACTIVE | 403 |
| Lockout after 5 failures | 5 failed logins lock account for 15 min, 429 | 429 |
| Per-IP rate limit 429 | 20 attempts from same IP → 429 | 429 |

### 2.3 Token Security

| Test | Description | Expected |
|------|-------------|----------|
| Valid token works | `/auth/me` with valid JWT returns 200 | 200 |
| Missing/garbage/tampered tokens | Invalid tokens return 401 | 401 |
| Expired token rejected | Token past 15-min TTL returns 401 | 401 |
| alg=none rejected | Algorithm-pinned HS256 rejects none | 401 |
| Wrong secret rejected | Token signed with different secret returns 401 | 401 |
| Wrong issuer/audience rejected | Token with wrong `iss` or `aud` returns 401 | 401 |

### 2.4 Refresh Token Security

| Test | Description | Expected |
|------|-------------|----------|
| Rotates tokens | Refresh returns new access + refresh token pair | 200 |
| Reuse revokes family | Reusing old refresh token revokes entire family | 401 |
| Garbage refresh rejected | Invalid refresh token returns 401 | 401 |

### 2.5 Logout Security

| Test | Description | Expected |
|------|-------------|----------|
| Revokes refresh + denylists JTI | Logout invalidates session; subsequent `/auth/me` with old token → 401 | 401 |

### 2.6 Password Change/Reset

| Test | Description | Expected |
|------|-------------|----------|
| Change password invalidates sessions | Old token rejected after password change | 401 |
| Change password returns fresh tokens | New token pair issued on success | 200 |
| Forgot-password identical response | Same 202 shape for known and unknown emails | 202 |
| Reset works once | Reset token single-use; second use rejected | 400 |
| Reset rejects garbage/expired | Invalid or expired reset token returns 400 | 400 |
| Reset invalidates all sessions | All existing sessions revoked after reset | 401 |
| Reset weak password rejected | Password failing policy returns 400 | 400 |

### 2.7 RBAC / IDOR

| Test | Description | Expected |
|------|-------------|----------|
| Patient cannot reach admin APIs | Patient token on admin routes → 403 | 403 |
| Pharmacist cannot manage another pharmacy | IDOR on pharmacyId → 403 | 403 |
| Warehouse manager cannot access another warehouse | IDOR on warehouseId → 403 | 403 |
| Warehouse cannot reach pharmacy/patient APIs | Cross-portal access → 403 | 403 |
| Patient cannot read/modify another address | IDOR on address → 403/404 | 403/404 |
| User cannot change own role | Profile update ignores `role` field | 200 (role unchanged) |
| Admin can set status + reset password | Admin user management works | 200 |
| Admin weak password rejected | Policy enforced on user creation | 400 |

### 2.8 CORS

| Test | Description | Expected |
|------|-------------|----------|
| Allowed origin reflected | CORS headers for allowed origin | 200 |
| Disallowed origin rejected | CORS headers absent for disallowed origin | 200 (no echo) |

---

## 3. Test File Location

- `D:\DawaLink-Backend\tests\auth.test.js` — 37 security tests
- `D:\DawaLink-Backend\tests\api.test.js` — 12 integration tests (includes OpenAPI endpoint count)
- Full suite: `npm test` = `node --test tests/*.test.js`

---

## 4. Test Results

- **37/37 auth security tests pass**
- **49/49 full backend suite pass**
- All attack simulations run only against localhost:5050 (this project)
