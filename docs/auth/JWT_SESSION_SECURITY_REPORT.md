# MARO — JWT Session Security Report

**Date:** 2026-12-14
**Scope:** Backend (`D:\DawaLink-Backend`) + Frontend (`D:\مشروع التخرج\maros`)
**Status:** Implemented and verified (49/49 backend tests pass)

---

## 1. Overview

JWT session security is hardened across the full stack. Access tokens are short-lived HS256 JWTs with pinned algorithm, validated issuer/audience, JTI denylist for logout, and `token_version` for global invalidation. Refresh tokens are rotating, SHA-256 hashed, stored server-side, with reuse-detection (family revocation).

---

## 2. JWT Configuration

| Setting | Value | Source |
|---------|-------|--------|
| Algorithm | HS256 (pinned) | `src/middleware/auth.js` |
| Issuer | `dawalink` | `src/middleware/auth.js` |
| Audience | `maro-app` | `src/middleware/auth.js` |
| Access TTL | 15 minutes | `JWT_ACCESS_EXPIRES_IN=15m` |
| Refresh TTL | 7 days | `JWT_REFRESH_EXPIRES_IN_DAYS=7` |
| Reset token TTL | 15 minutes | `RESET_TOKEN_TTL_MINUTES=15` |
| JTI denylist | Enabled on logout | `revokeJti()` |
| Global invalidation | `token_version` column | `users.token_version` |

---

## 3. Access Token (`/auth/me` verification)

- Signed with HS256, issuer `dawalink`, audience `maro-app`
- JTI (JWT ID) included for denylisting
- Expires after 15 minutes
- Validated on every authenticated request:
  1. Algorithm must be HS256 (alg=none rejected)
  2. Signature verified with configured secret
  3. Issuer must be `dawalink`
  4. Audience must be `maro-app`
  5. JTI not in denylist
  6. `token_version` matches user's current version
  7. User status is not `suspended`/`inactive`

---

## 4. Refresh Token Rotation

- Refresh tokens stored SHA-256 hashed in `refresh_tokens` table
- Each refresh token belongs to a token family (`family_id`)
- On refresh:
  1. Present refresh token hash is looked up
  2. If not found or revoked → 401, entire family revoked (reuse detection)
  3. Old refresh token revoked (`revoked_at` set)
  4. New access + refresh token pair issued
- On logout: current refresh token revoked + access token JTI denylisted + `token_version` bumped

---

## 5. Logout Behaviour

- POST `/api/auth/logout` with Bearer access token + refresh token body
- Revokes the refresh token (sets `revoked_at`)
- Denylists the access token JTI
- Bumps `token_version` on the user record (invalidates all other sessions)
- Frontend `logout()` also clears all localStorage keys (access, refresh, user, legacy keys)

---

## 6. Token Invalidation Scenarios

| Scenario | Mechanism |
|----------|-----------|
| User logs out | JTI denylisted + refresh revoked + `token_version` bumped |
| Password changed | `token_version` bumped → all sessions invalidated |
| Password reset | `token_version` bumped → all sessions invalidated |
| Admin resets user password | `token_version` bumped → all user sessions invalidated |
| Admin suspends/deactivates user | Status check on `/auth/me` → 403 |
| Refresh token reuse detected | Entire token family revoked |
| Expired access token | Auto-refreshed via `ensureFreshToken()`; if refresh fails → session cleared |
| Tampered token (wrong secret/alg/issuer/aud) | 401 on verification |

---

## 7. Frontend Session Handling (`lib/auth/http-session.js`)

- Access token stored in `localStorage` as `maros-auth-token`
- Refresh token stored in `localStorage` as `maros-refresh-token`
- User data stored as `maros-auth-user`
- `ensureFreshToken()`: auto-refreshes if token expires within 60 seconds
- `refreshSession()`: single in-flight guard prevents concurrent refresh races
- `authFetch()`: automatic 401 → refresh → retry; on refresh failure → clear session + throw SESSION_EXPIRED
- `verifySession()`: `GET /auth/me` with 30-second cache to avoid per-mount requests
- Legacy keys cleared on logout: `maros-warehouse-token`, `maros-admin-token`, `maros-pharmacist-token`, `maros-auth-v1`, `maros-role-session-v1:*`, `maros-pharmacist-v1`

---

## 8. No Secrets in Frontend

- No JWT signing keys, secrets, or backend credentials in frontend source
- All token operations go through `http://localhost:5050/api`
- `NEXT_PUBLIC_DATA_MODE=http` and `NEXT_PUBLIC_API_BASE_URL` are public config only
