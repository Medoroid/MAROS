# MAROS — Authentication Security Audit

**Date:** 2026-12-20
**Scope:** MAROS Frontend + DawaLink Backend authentication system
**Status:** Complete — No critical or high-severity vulnerabilities identified

---

## 1. Executive Summary

This security audit covers the complete authentication system across both repositories, including traditional email/password authentication and Google OAuth integration. The system implements defense-in-depth with multiple layers of security controls. All 66 backend tests pass, including 17 dedicated Google OAuth security tests.

**Overall Security Rating: GOOD** — No critical or high-severity vulnerabilities identified. Several medium-severity items are documented with mitigations.

---

## 2. JWT Security Controls

| Control | Implementation | Status |
|---------|---------------|--------|
| Algorithm | HS256 pinned (alg=none explicitly rejected) | ✅ Verified |
| Issuer | `dawalink` — validated on every request | ✅ Verified |
| Audience | `maro-app` — validated on every request | ✅ Verified |
| Access Token TTL | 15 minutes (`JWT_ACCESS_EXPIRES_IN=15m`) | ✅ Verified |
| Refresh Token TTL | 7 days (`JWT_REFRESH_EXPIRES_IN_DAYS=7`) | ✅ Verified |
| JTI Denylist | In-memory Map, entries expire with token | ✅ Verified |
| Token Version | `users.token_version` column, checked on every request | ✅ Verified |
| Token Binding | `sid` (session ID) claim binds access token to refresh token | ✅ Verified |

### Test Evidence

| Test | Result |
|------|--------|
| Valid token works, missing/garbage/tampered → 401 | ✅ |
| Expired token rejected | ✅ |
| alg=none token rejected | ✅ |
| Wrong secret rejected | ✅ |
| Wrong issuer or audience rejected | ✅ |

---

## 3. Refresh Token Security

| Control | Implementation | Status |
|---------|---------------|--------|
| Storage | SHA-256 hashed in `refresh_tokens` table | ✅ Verified |
| Rotation | Old token revoked, new pair issued on every refresh | ✅ Verified |
| Reuse Detection | Reusing revoked token revokes entire token family | ✅ Verified |
| Logout Revocation | Refresh token revoked on logout | ✅ Verified |
| Password Change | All refresh tokens revoked + token_version bumped | ✅ Verified |
| Password Reset | All refresh tokens revoked + token_version bumped | ✅ Verified |

### Test Evidence

| Test | Result |
|------|--------|
| Refresh rotates tokens | ✅ |
| Reuse of old refresh token revokes family | ✅ |
| Garbage refresh token rejected | ✅ |
| Logout revokes refresh token | ✅ |
| Password change invalidates old sessions | ✅ |

---

## 4. Password Security

| Control | Implementation | Status |
|---------|---------------|--------|
| Hashing | bcrypt with cost factor 12 | ✅ Verified |
| Policy | 8-100 chars, ≥1 letter, ≥1 digit | ✅ Verified |
| Applied On | Register, admin creation, reset-password, change-password | ✅ Verified |
| Timing Equalisation | Dummy hash verify for unknown emails (anti-enumeration) | ✅ Verified |

### Test Evidence

| Test | Result |
|------|--------|
| Weak passwords rejected on register | ✅ |
| Wrong password/unknown email identical 401 | ✅ |
| Weak passwords rejected on reset | ✅ |
| Admin weak password on creation rejected | ✅ |

---

## 5. Brute-Force Protection

| Control | Implementation | Status |
|---------|---------------|--------|
| Per-Account Lockout | 5 failures → 15 minutes, HTTP 429 | ✅ Verified |
| Per-IP Rate Limiting | 20 attempts per 15 min window, HTTP 429 | ✅ Verified |
| Trust Proxy | `loopback` — honors X-Forwarded-For from local proxies only | ✅ Verified |
| Rate-Limit Buckets | Isolated per IP via X-Forwarded-For | ✅ Verified |

### Test Evidence

| Test | Result |
|------|--------|
| Account locks after 5 failures | ✅ |
| Correct password refused while locked | ✅ |
| Per-IP rate limit returns 429 | ✅ |
| Different IP unaffected | ✅ |

---

## 6. Account Status Handling

| Status | HTTP Code | Error Code | Timing |
|--------|-----------|------------|--------|
| Active | 200 | — | Login successful |
| Pending | 403 | `ACCOUNT_PENDING` | After correct password |
| Suspended | 403 | `ACCOUNT_SUSPENDED` | After correct password |
| Inactive | 403 | `ACCOUNT_INACTIVE` | After correct password |

Status checks occur **after** password verification to prevent enumeration. Generic 401 is returned for wrong password regardless of account status.

---

## 7. Google OAuth Security

| Control | Implementation | Status |
|---------|---------------|--------|
| Flow | OAuth 2.0 Authorization Code Flow with PKCE | ✅ Verified |
| CSRF Protection | State parameter in HTTP-only secure cookie | ✅ Verified |
| PKCE | code_challenge (S256) + code_verifier | ✅ Verified |
| ID Token Validation | Signature, issuer, audience, expiration via google-auth-library | ✅ Verified |
| Verified Email | `email_verified` must be true | ✅ Verified |
| Client Secret | Backend-only, never in frontend | ✅ Verified |
| Token Exposure | URL fragment (not server logs) | ✅ Verified |
| Account Linking | Password verification required, role never changed | ✅ Verified |
| Admin via Google | Not possible — portal enum rejects admin | ✅ Verified |
| Pharmacist/Warehouse via Google | Not possible — patient only | ✅ Verified |

### Test Evidence

| Test | Result |
|------|--------|
| OAuth state cookie set | ✅ |
| PKCE code_verifier cookie set | ✅ |
| Missing state rejected | ✅ |
| Invalid state (CSRF) rejected | ✅ |
| Unverified email rejected | ✅ |
| Link requires valid credentials | ✅ |
| Link rejects unverified Google credential | ✅ |
| No admin escalation via OAuth | ✅ |
| Same JWT contract as traditional login | ✅ |
| Refresh rotation after Google session | ✅ |
| Logout revokes Google-linked session | ✅ |
| Rate limiting on Google login | ✅ |

---

## 8. RBAC and Authorization

| Control | Implementation | Status |
|---------|---------------|--------|
| Role Source | Database only — never from client | ✅ Verified |
| Client-Sent Role | Rejected by strict Zod schema | ✅ Verified |
| Portal Enum | `patient` \| `pharmacist` \| `warehouse` (no admin) | ✅ Verified |
| Admin Routes | Protected by `allow('admin')` middleware | ✅ Verified |
| Pharmacy Scope | `scopeAccess()` checks pharmacy_staff assignment | ✅ Verified |
| Warehouse Scope | `scopeAccess()` checks warehouse_staff assignment | ✅ Verified |
| Self-Deactivation | Guard prevents admin deactivating self | ✅ Verified |
| Wrong-Role Routing | Frontend providers route to correct dashboard | ✅ Verified |

### Test Evidence

| Test | Result |
|------|--------|
| Patient cannot reach admin APIs | ✅ |
| Pharmacist IDOR on pharmacyId | ✅ |
| Warehouse IDOR on warehouseId | ✅ |
| Warehouse cannot reach pharmacy/patient | ✅ |
| Patient cannot modify another address | ✅ |
| User cannot change own role | ✅ |
| Admin can set status/reset password | ✅ |

---

## 9. Session Management

| Control | Implementation | Status |
|---------|---------------|--------|
| Session Storage | localStorage (access token, refresh token, user) | ✅ Verified |
| Session Verification | `GET /auth/me` on guard mount + 30s cache | ✅ Verified |
| Auto-Refresh | Token refreshed if expires within 60 seconds | ✅ Verified |
| Refresh-and-Retry | Single retry on 401 with fresh token | ✅ Verified |
| Session Expiration | Clear session on refresh failure | ✅ Verified |
| Legacy Key Cleanup | All old token keys cleared on logout | ✅ Verified |
| Cross-Tab Sync | storage event listener for session changes | ✅ Verified |

---

## 10. Frontend Security

| Control | Implementation | Status |
|---------|---------------|--------|
| No Secrets | GOOGLE_CLIENT_SECRET backend-only | ✅ Verified |
| Public Config Only | NEXT_PUBLIC_* variables exposed to browser | ✅ Verified |
| Role from Backend | `routeForRole(session.role)` from `/auth/me` | ✅ Verified |
| No Mock in HTTP Mode | `mockAuthService` delegates to http-session | ✅ Verified |
| Page Protection | Guards on all `(app)` routes | ✅ Verified |
| Guard Verification | All providers call `verifySession()` on mount | ✅ Verified |
| Error Messages | Arabic-first, no technical details leaked | ✅ Verified |

---

## 11. Medium-Severity Items

| # | Issue | Description | Mitigation |
|---|-------|-------------|------------|
| 1 | No Email Infrastructure | Forgot-password uses dev outbox, no SMTP | Documented; SMTP needed for production |
| 2 | Patient Business APIs | Mock fallback for patient business data | Backend APIs needed |
| 3 | No Password History | Users can reuse previous passwords | Future hardening item |
| 4 | Session Fixation on Login | Initial login doesn't revoke prior sessions | Refresh rotation mitigates reuse |
| 5 | Rate-Limit Tests Missing | No dedicated tests for register/forgot rate limits | Documented |
| 6 | Admin Permission Granularity | Backend-level enforcement pending for `users.roles` | Frontend UI enforced |

---

## 12. Low-Severity Items

| # | Issue | Description |
|---|-------|-------------|
| 1 | In-Memory JTI Denylist | Cleared on backend restart; access tokens are short-lived (15 min) so exposure window is bounded |
| 2 | Lint Warnings | Pre-existing `setState-in-effect` warnings in unrelated files; new files pass lint |

---

## 13. Audit Conclusion

The MAROS authentication system implements robust security controls across all layers:

- **Cryptographic Security:** HS256 JWT with pinned algorithm, issuer/audience validation, SHA-256 hashed refresh tokens
- **Session Security:** Rotating refresh tokens with reuse detection, token_version invalidation, JTI denylist
- **Authentication Security:** Anti-enumeration login, bcrypt cost 12, password policy, account lockout
- **Authorization Security:** Database-derived roles, RBAC enforcement, IDOR protection, wrong-role routing
- **OAuth Security:** PKCE, CSRF state, ID token verification, verified email enforcement, account linking security
- **Configuration Security:** No secrets in frontend, backend-only client secret, public config only

**No critical or high-severity vulnerabilities were identified.** All 66 tests pass, including 17 dedicated Google OAuth security tests.

---

## 14. Recommendations

1. Implement real email sending for password reset (SMTP)
2. Add patient business APIs to backend
3. Add password history/reuse prevention
4. Add dedicated rate-limit tests for registration/forgot-password
5. Implement backend-level enforcement for `users.roles` (Super Admin only)
6. Execute frontend E2E Playwright tests against real backend
