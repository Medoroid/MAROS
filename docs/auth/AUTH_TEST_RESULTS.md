# MARO — Auth Test Results

**Date:** 2026-12-14
**Scope:** Backend (`D:\DawaLink-Backend`)
**Command:** `npm test` = `node --test tests/*.test.js`

---

## 1. Full Suite Results

| Metric | Value |
|--------|-------|
| Total tests | 49 |
| Passed | 49 |
| Failed | 0 |
| Cancelled | 0 |
| Skipped | 0 |
| Duration | ~40 seconds |

## 2. Auth Security Test Results (37 tests)

All 37 tests in `tests/auth.test.js` pass:

| # | Test | Status |
|---|------|--------|
| 1 | register: patient registration works | ✅ |
| 2 | register: client-sent role rejected | ✅ |
| 3 | register: unknown portal rejected | ✅ |
| 4 | register: pharmacist portal creates pharmacy+staff | ✅ |
| 5 | register: warehouse portal creates warehouse+staff | ✅ |
| 6 | register: duplicate email → 409 | ✅ |
| 7 | register: weak passwords rejected | ✅ |
| 8 | register: malformed phone rejected | ✅ |
| 9 | login: success returns user + tokens | ✅ |
| 10 | login: wrong password = unknown email (anti-enumeration) | ✅ |
| 11 | login: pending account → ACCOUNT_PENDING | ✅ |
| 12 | login: suspended account → ACCOUNT_SUSPENDED | ✅ |
| 13 | login: inactive account → ACCOUNT_INACTIVE | ✅ |
| 14 | login: lockout after 5 failures | ✅ |
| 15 | login: per-IP rate limit 429 | ✅ |
| 16 | token: valid token works | ✅ |
| 17 | token: missing/garbage/tampered → 401 | ✅ |
| 18 | token: expired → 401 | ✅ |
| 19 | token: alg=none rejected | ✅ |
| 20 | token: wrong secret rejected | ✅ |
| 21 | token: wrong issuer/audience rejected | ✅ |
| 22 | refresh: rotates tokens | ✅ |
| 23 | refresh: reuse revokes family | ✅ |
| 24 | refresh: garbage rejected | ✅ |
| 25 | logout: revokes refresh + denylists JTI | ✅ |
| 26 | password change: invalidates old sessions | ✅ |
| 27 | password change: returns fresh tokens | ✅ |
| 28 | forgot-password: identical response | ✅ |
| 29 | reset-password: works once | ✅ |
| 30 | reset-password: rejects garbage/expired | ✅ |
| 31 | reset-password: invalidates all sessions | ✅ |
| 32 | reset-password: weak password rejected | ✅ |
| 33 | rbac: patient cannot reach admin APIs | ✅ |
| 34 | rbac: pharmacist IDOR on pharmacyId | ✅ |
| 35 | rbac: warehouse IDOR on warehouseId | ✅ |
| 36 | rbac: warehouse cannot reach pharmacy/patient | ✅ |
| 37 | idor/admin/cors tests | ✅ |

## 3. Integration Test Results (12 tests)

All tests in `tests/api.test.js` pass:

| # | Test | Status |
|---|------|--------|
| 1 | Swagger served and endpoints documented (132 endpoints) | ✅ |
| 2 | Patient registration/login; no role elevation | ✅ |
| 3 | Suggestions include Arabic/English/aliases/typos | ✅ |
| 4 | Nearby pharmacies sorted, excluding out of stock | ✅ |
| 5 | Pharmacist updates assigned pharmacy only | ✅ |
| 6 | Warehouse catalog visible to pharmacist, edit by manager only | ✅ |
| 7 | Admin creates/assigns pharmacy; staff stock permission works | ✅ |
| 8 | Patient orders checkout atomically | ✅ |

Plus CSV parser and importer tests (5 tests).

## 5. Backend Verification

- `npm test` exits with code 0 (all 49/49 pass)
- OpenAPI spec validated (no duplicate keys, valid YAML)
- All new auth endpoints documented: register, login, me, refresh, logout, forgot-password, reset-password, change-password
